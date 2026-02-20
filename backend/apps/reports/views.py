from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.http import FileResponse, HttpResponse
from .models import DiagnosticReport, ReportTemplate
from .serializers import (
    DiagnosticReportSerializer,
    DiagnosticReportDetailSerializer,
    DiagnosticReportCreateSerializer,
    ReportTemplateSerializer
)
from .pdf_generator import generate_report_pdf


class DiagnosticReportViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing diagnostic reports.
    
    Patients can:
    - View their own reports
    
    Dentists can:
    - Create reports for their patients
    - View and edit their reports
    - Finalize reports
    - Generate PDF exports
    
    Admins can:
    - View all reports
    - Full CRUD operations
    """
    queryset = DiagnosticReport.objects.select_related(
        'patient', 'dentist', 'finalized_by'
    ).prefetch_related('diagnoses', 'images')
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['report_title', 'patient__first_name', 'patient__last_name']
    ordering_fields = ['report_date', 'created_at', 'status']
    ordering = ['-report_date', '-created_at']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return DiagnosticReportCreateSerializer
        elif self.action == 'retrieve':
            return DiagnosticReportDetailSerializer
        return DiagnosticReportSerializer
    
    def get_queryset(self):
        """Filter reports based on user role"""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role == 'patient':
            # Patients can only see their own reports
            queryset = queryset.filter(patient=user)
        elif user.role == 'dentist':
            # Dentists can see reports they created
            queryset = queryset.filter(dentist=user)
        # Admins can see all reports
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by patient
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date:
            queryset = queryset.filter(report_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(report_date__lte=end_date)
        
        return queryset
    
    @action(detail=True, methods=['post'])
    def add_diagnosis(self, request, pk=None):
        """Add a diagnosis to the report"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only modify your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if report is finalized
        if report.status == 'finalized':
            return Response(
                {'error': 'Cannot modify finalized reports.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        diagnosis_id = request.data.get('diagnosis_id')
        if not diagnosis_id:
            return Response(
                {'error': 'diagnosis_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from apps.diagnoses.models import Diagnosis
            diagnosis = Diagnosis.objects.get(id=diagnosis_id)
            report.diagnoses.add(diagnosis)
            report.save()
            
            serializer = DiagnosticReportDetailSerializer(report)
            return Response(serializer.data)
        except Diagnosis.DoesNotExist:
            return Response(
                {'error': 'Diagnosis not found.'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['post'])
    def add_image(self, request, pk=None):
        """Add an image to the report"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only modify your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if report is finalized
        if report.status == 'finalized':
            return Response(
                {'error': 'Cannot modify finalized reports.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        image_id = request.data.get('image_id')
        if not image_id:
            return Response(
                {'error': 'image_id is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            from apps.images.models import DentalImage
            image = DentalImage.objects.get(id=image_id)
            report.images.add(image)
            report.save()
            
            serializer = DiagnosticReportDetailSerializer(report)
            return Response(serializer.data)
        except DentalImage.DoesNotExist:
            return Response(
                {'error': 'Image not found.'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['post'])
    def finalize(self, request, pk=None):
        """Finalize the report (dentist/admin only)"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role not in ['dentist', 'admin']:
            return Response(
                {'error': 'Only dentists and administrators can finalize reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only finalize your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Check if already finalized
        if report.status == 'finalized':
            return Response(
                {'error': 'This report is already finalized.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Finalize the report
        report.status = 'finalized'
        report.finalized_by = user
        report.finalized_at = timezone.now()
        report.save()
        
        serializer = self.get_serializer(report)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def download_pdf(self, request, pk=None):
        """Download report as PDF"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'patient' and report.patient != user:
            return Response(
                {'error': 'You can only download your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        elif user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only download your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            pdf_file = generate_report_pdf(report)
            
            response = HttpResponse(pdf_file.read(), content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="report_{report.id}_{report.report_date}.pdf"'
            
            return response
        except Exception as e:
            return Response(
                {'error': f'Failed to generate PDF: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        """Generate PDF version of the report"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'patient' and report.patient != user:
            return Response(
                {'error': 'You can only generate PDFs for your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only generate PDFs for your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # TODO: Implement PDF generation using ReportLab or WeasyPrint
        # For now, return a placeholder response
        
        return Response({
            'message': 'PDF generation is not yet implemented.',
            'report_id': str(report.id),
            'report_title': report.report_title
        })
    
    @action(detail=True, methods=['get'])
    def download_pdf(self, request, pk=None):
        """Download PDF version of the report"""
        report = self.get_object()
        user = request.user
        
        # Check permissions
        if user.role == 'patient' and report.patient != user:
            return Response(
                {'error': 'You can only download your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if user.role == 'dentist' and report.dentist != user:
            return Response(
                {'error': 'You can only download your own reports.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if not report.pdf_file:
            return Response(
                {'error': 'PDF file not generated yet. Please generate it first.'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Return the PDF file
        return FileResponse(
            report.pdf_file.open('rb'),
            as_attachment=True,
            filename=f'report_{report.id}.pdf'
        )


class ReportTemplateViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing report templates.
    Only admins can manage templates.
    """
    queryset = ReportTemplate.objects.all()
    serializer_class = ReportTemplateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        """Filter active templates for non-admin users"""
        user = self.request.user
        queryset = super().get_queryset()
        
        if user.role != 'admin':
            queryset = queryset.filter(is_active=True)
        
        return queryset
    
    def perform_create(self, serializer):
        """Set created_by to current user"""
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['post'])
    def set_default(self, request, pk=None):
        """Set template as default (admin only)"""
        user = request.user
        
        if user.role != 'admin':
            return Response(
                {'error': 'Only administrators can set default templates.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        template = self.get_object()
        
        # Remove default from all other templates
        ReportTemplate.objects.filter(is_default=True).update(is_default=False)
        
        # Set this template as default
        template.is_default = True
        template.save()
        
        serializer = self.get_serializer(template)
        return Response(serializer.data)
