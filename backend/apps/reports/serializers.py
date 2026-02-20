from rest_framework import serializers
from .models import DiagnosticReport, ReportTemplate
from apps.accounts.serializers import UserSerializer
from apps.diagnoses.serializers import DiagnosisSerializer
from apps.images.serializers import DentalImageSerializer


class ReportTemplateSerializer(serializers.ModelSerializer):
    """Serializer for report templates"""
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    
    class Meta:
        model = ReportTemplate
        fields = [
            'id', 'name', 'description', 'header_html', 'footer_html',
            'css_styles', 'include_medical_history', 'include_images',
            'include_ai_findings', 'include_treatment_plan', 'include_heatmaps',
            'logo', 'clinic_name', 'clinic_address', 'clinic_contact',
            'is_default', 'is_active', 'created_at', 'updated_at',
            'created_by', 'created_by_name'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class DiagnosticReportSerializer(serializers.ModelSerializer):
    """Serializer for diagnostic reports"""
    patient_name = serializers.CharField(source='patient.get_full_name', read_only=True)
    dentist_name = serializers.CharField(source='dentist.get_full_name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    total_diagnoses_count = serializers.IntegerField(read_only=True)
    severe_conditions_count = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = DiagnosticReport
        fields = [
            'id', 'patient', 'patient_name', 'dentist', 'dentist_name',
            'report_title', 'report_date', 'status', 'status_display',
            'chief_complaint', 'medical_history_summary', 'clinical_findings',
            'ai_findings_summary', 'differential_diagnoses', 'final_diagnosis',
            'treatment_plan', 'treatment_recommendations', 'follow_up_instructions',
            'dentist_notes', 'patient_notes',
            'pdf_file', 'pdf_generated_at',
            'total_diagnoses_count', 'severe_conditions_count',
            'created_at', 'updated_at', 'finalized_at', 'finalized_by'
        ]
        read_only_fields = [
            'id', 'pdf_generated_at', 'created_at', 'updated_at',
            'finalized_at', 'finalized_by'
        ]


class DiagnosticReportDetailSerializer(DiagnosticReportSerializer):
    """Detailed serializer with related diagnoses and images"""
    diagnoses = DiagnosisSerializer(many=True, read_only=True)
    images = DentalImageSerializer(many=True, read_only=True)
    patient_info = UserSerializer(source='patient', read_only=True)
    dentist_info = UserSerializer(source='dentist', read_only=True)
    finalized_by_info = UserSerializer(source='finalized_by', read_only=True)
    
    class Meta(DiagnosticReportSerializer.Meta):
        fields = DiagnosticReportSerializer.Meta.fields + [
            'diagnoses', 'images', 'patient_info', 'dentist_info', 'finalized_by_info'
        ]


class DiagnosticReportCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating diagnostic reports"""
    
    class Meta:
        model = DiagnosticReport
        fields = [
            'patient', 'report_title', 'report_date',
            'chief_complaint', 'medical_history_summary',
            'clinical_findings', 'ai_findings_summary',
            'differential_diagnoses', 'final_diagnosis',
            'treatment_plan', 'treatment_recommendations',
            'follow_up_instructions', 'dentist_notes', 'patient_notes'
        ]
    
    def create(self, validated_data):
        """Create report with current user as dentist"""
        user = self.context['request'].user
        validated_data['dentist'] = user
        validated_data['status'] = 'draft'
        return super().create(validated_data)
