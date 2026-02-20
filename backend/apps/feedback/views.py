from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Avg, Count, Q
from .models import Feedback, SentimentAnalysisLog
from .serializers import (
    FeedbackSerializer,
    FeedbackCreateSerializer,
    FeedbackResponseSerializer,
    SentimentAnalysisLogSerializer
)
from apps.audit.models import log_user_action


class FeedbackViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing patient feedback.
    
    Patients can:
    - Create feedback for their appointments
    - View their own feedback
    - Edit their own feedback (before dentist response)
    
    Dentists can:
    - View feedback for their appointments
    - Respond to feedback
    
    Admins can:
    - View all feedback
    - Access sentiment analysis results
    - Generate performance reports
    """
    queryset = Feedback.objects.select_related('patient', 'dentist', 'appointment', 'responded_by')
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['review_text', 'patient__first_name', 'patient__last_name']
    ordering_fields = ['created_at', 'overall_rating', 'sentiment_score']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return FeedbackCreateSerializer
        elif self.action == 'respond':
            return FeedbackResponseSerializer
        return FeedbackSerializer
    
    def perform_create(self, serializer):
        obj = serializer.save()
        try:
            log_user_action(
                user=self.request.user,
                action='FEEDBACK_CREATE',
                resource='Feedback',
                resource_id=str(obj.id)
            )
        except Exception:
            pass
    
    def get_queryset(self):
        """Filter feedback based on user role"""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role == 'patient':
            # Patients can only see their own feedback
            queryset = queryset.filter(patient=user)
        elif user.role == 'dentist':
            # Dentists can see feedback for their appointments
            queryset = queryset.filter(dentist=user)
        # Admins can see all feedback
        
        # Filter by published status
        if user.role != 'admin':
            queryset = queryset.filter(is_published=True)
        
        # Filter by sentiment
        sentiment = self.request.query_params.get('sentiment')
        if sentiment:
            queryset = queryset.filter(sentiment_label=sentiment)
        
        # Filter by rating range
        min_rating = self.request.query_params.get('min_rating')
        max_rating = self.request.query_params.get('max_rating')
        if min_rating:
            queryset = queryset.filter(overall_rating__gte=min_rating)
        if max_rating:
            queryset = queryset.filter(overall_rating__lte=max_rating)
        
        return queryset
    
    @action(detail=True, methods=['post'])
    def respond(self, request, pk=None):
        """Respond to feedback (dentist/admin only)"""
        feedback = self.get_object()
        user = request.user
        
        # Only dentists and admins can respond
        if user.role not in ['dentist', 'admin']:
            return Response(
                {'error': 'Only dentists and administrators can respond to feedback.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Dentists can only respond to their own feedback
        if user.role == 'dentist' and feedback.dentist != user:
            return Response(
                {'error': 'You can only respond to your own feedback.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(feedback, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        try:
            log_user_action(
                user=user,
                action='FEEDBACK_RESPOND',
                resource='Feedback',
                resource_id=str(feedback.id)
            )
        except Exception:
            pass
        
        return Response(FeedbackSerializer(feedback).data)
    
    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get feedback statistics"""
        user = request.user
        
        # Base queryset
        if user.role == 'patient':
            queryset = Feedback.objects.filter(patient=user)
        elif user.role == 'dentist':
            queryset = Feedback.objects.filter(dentist=user)
        else:
            queryset = Feedback.objects.all()
        
        # Calculate statistics
        stats = queryset.aggregate(
            total_feedback=Count('id'),
            average_rating=Avg('overall_rating'),
            average_diagnosis_rating=Avg('diagnosis_rating'),
            average_wait_time_rating=Avg('wait_time_rating'),
            average_staff_rating=Avg('staff_rating'),
            positive_count=Count('id', filter=Q(sentiment_label='positive')),
            neutral_count=Count('id', filter=Q(sentiment_label='neutral')),
            negative_count=Count('id', filter=Q(sentiment_label='negative')),
        )
        
        # Rating distribution
        rating_distribution = {}
        for i in range(1, 6):
            rating_distribution[f'{i}_star'] = queryset.filter(overall_rating=i).count()
        
        return Response({
            **stats,
            'rating_distribution': rating_distribution
        })
    
    @action(detail=False, methods=['get'])
    def sentiment_analysis(self, request):
        """Get sentiment analysis overview (admin only)"""
        user = request.user
        
        if user.role != 'admin':
            return Response(
                {'error': 'Only administrators can access sentiment analysis.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get sentiment distribution over time
        feedback_with_sentiment = Feedback.objects.exclude(sentiment_label__isnull=True)
        
        sentiment_stats = {
            'total_analyzed': feedback_with_sentiment.count(),
            'positive': feedback_with_sentiment.filter(sentiment_label='positive').count(),
            'neutral': feedback_with_sentiment.filter(sentiment_label='neutral').count(),
            'negative': feedback_with_sentiment.filter(sentiment_label='negative').count(),
            'average_sentiment_score': feedback_with_sentiment.aggregate(
                avg_score=Avg('sentiment_score')
            )['avg_score']
        }
        
        # Get common topics
        all_topics = []
        for feedback in feedback_with_sentiment:
            all_topics.extend(feedback.key_topics)
        
        from collections import Counter
        topic_counts = Counter(all_topics)
        
        return Response({
            'sentiment_statistics': sentiment_stats,
            'top_topics': dict(topic_counts.most_common(10))
        })
    
    @action(detail=False, methods=['get'])
    def dentist_performance(self, request):
        """Get dentist performance based on feedback (admin only)"""
        user = request.user
        
        if user.role != 'admin':
            return Response(
                {'error': 'Only administrators can access performance reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Get performance metrics per dentist
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        dentists = User.objects.filter(role='dentist')
        performance_data = []
        
        for dentist in dentists:
            feedback_qs = Feedback.objects.filter(dentist=dentist)
            
            stats = feedback_qs.aggregate(
                total_reviews=Count('id'),
                average_rating=Avg('overall_rating'),
                positive_sentiment=Count('id', filter=Q(sentiment_label='positive')),
                negative_sentiment=Count('id', filter=Q(sentiment_label='negative')),
            )
            
            performance_data.append({
                'dentist_id': str(dentist.id),
                'dentist_name': dentist.get_full_name(),
                **stats
            })
        
        # Sort by average rating
        performance_data.sort(key=lambda x: x['average_rating'] or 0, reverse=True)
        
        return Response(performance_data)


class SentimentAnalysisLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only viewset for sentiment analysis logs (admin only).
    """
    queryset = SentimentAnalysisLog.objects.select_related('feedback')
    serializer_class = SentimentAnalysisLogSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.OrderingFilter]
    ordering = ['-created_at']
    
    def get_queryset(self):
        """Only admins can access sentiment logs"""
        user = self.request.user
        if user.role != 'admin':
            return SentimentAnalysisLog.objects.none()
        return super().get_queryset()
