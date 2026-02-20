"""
Django Admin Configuration for Medical History App
"""
from django.contrib import admin
from .models import (
    MedicalHistory,
    MedicalCondition,
    Medication,
    Allergy,
    Surgery
)


class MedicalConditionInline(admin.TabularInline):
    """Inline admin for medical conditions"""
    model = MedicalCondition
    extra = 1
    fields = ['name', 'diagnosed_date', 'is_current', 'severity']


class MedicationInline(admin.TabularInline):
    """Inline admin for medications"""
    model = Medication
    extra = 1
    fields = ['name', 'dosage', 'frequency', 'is_current']


class AllergyInline(admin.TabularInline):
    """Inline admin for allergies"""
    model = Allergy
    extra = 1
    fields = ['allergen', 'allergy_type', 'severity', 'reaction']


class SurgeryInline(admin.TabularInline):
    """Inline admin for surgeries"""
    model = Surgery
    extra = 1
    fields = ['procedure_name', 'surgery_date', 'surgeon']


@admin.register(MedicalHistory)
class MedicalHistoryAdmin(admin.ModelAdmin):
    """Admin interface for Medical History"""
    list_display = [
        'patient_name', 'blood_type', 'completed',
        'last_reviewed', 'reviewed_by', 'updated_at'
    ]
    list_filter = [
        'completed', 'blood_type', 'smoking_status',
        'alcohol_consumption', 'dental_anxiety', 'is_pregnant'
    ]
    search_fields = [
        'patient__username', 'patient__email',
        'patient__first_name', 'patient__last_name'
    ]
    readonly_fields = ['created_at', 'updated_at', 'last_reviewed']
    date_hierarchy = 'updated_at'
    inlines = [
        MedicalConditionInline,
        MedicationInline,
        AllergyInline,
        SurgeryInline
    ]
    
    fieldsets = (
        ('Patient Information', {
            'fields': ('patient',)
        }),
        ('Emergency Contact', {
            'fields': (
                'emergency_contact_name',
                'emergency_contact_phone',
                'emergency_contact_relationship'
            )
        }),
        ('Medical Information', {
            'fields': ('blood_type', 'height', 'weight')
        }),
        ('Lifestyle Habits', {
            'fields': (
                'smoking_status', 'smoking_frequency',
                'alcohol_consumption'
            )
        }),
        ('Dental Health', {
            'fields': (
                'previous_dental_issues', 'dental_anxiety',
                'gum_bleeding', 'tooth_sensitivity',
                'jaw_pain', 'grinding_teeth'
            )
        }),
        ('Pregnancy Information', {
            'fields': ('is_pregnant', 'pregnancy_trimester'),
            'classes': ('collapse',)
        }),
        ('Additional Information', {
            'fields': ('additional_notes',)
        }),
        ('Status & Review', {
            'fields': (
                'completed', 'last_reviewed', 'reviewed_by'
            )
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def patient_name(self, obj):
        """Display patient's full name"""
        return obj.patient.get_full_name()
    patient_name.short_description = 'Patient'


@admin.register(MedicalCondition)
class MedicalConditionAdmin(admin.ModelAdmin):
    """Admin interface for Medical Conditions"""
    list_display = [
        'name', 'patient_name', 'severity',
        'is_current', 'diagnosed_date'
    ]
    list_filter = ['is_current', 'severity', 'diagnosed_date']
    search_fields = [
        'name', 'notes',
        'medical_history__patient__username'
    ]
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'diagnosed_date'
    
    fieldsets = (
        ('Condition Information', {
            'fields': (
                'medical_history', 'name', 'diagnosed_date'
            )
        }),
        ('Status', {
            'fields': ('is_current', 'severity', 'notes')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def patient_name(self, obj):
        """Display patient's name"""
        return obj.medical_history.patient.get_full_name()
    patient_name.short_description = 'Patient'


@admin.register(Medication)
class MedicationAdmin(admin.ModelAdmin):
    """Admin interface for Medications"""
    list_display = [
        'name', 'patient_name', 'dosage',
        'frequency', 'is_current', 'start_date'
    ]
    list_filter = ['is_current', 'start_date']
    search_fields = [
        'name', 'purpose', 'prescribed_by',
        'medical_history__patient__username'
    ]
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'start_date'
    
    fieldsets = (
        ('Medication Information', {
            'fields': (
                'medical_history', 'name', 'dosage', 'frequency'
            )
        }),
        ('Duration', {
            'fields': ('start_date', 'end_date', 'is_current')
        }),
        ('Prescription Details', {
            'fields': ('prescribed_by', 'purpose')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def patient_name(self, obj):
        """Display patient's name"""
        return obj.medical_history.patient.get_full_name()
    patient_name.short_description = 'Patient'


@admin.register(Allergy)
class AllergyAdmin(admin.ModelAdmin):
    """Admin interface for Allergies"""
    list_display = [
        'allergen', 'patient_name', 'allergy_type',
        'severity', 'diagnosed_date'
    ]
    list_filter = ['allergy_type', 'severity', 'diagnosed_date']
    search_fields = [
        'allergen', 'reaction', 'notes',
        'medical_history__patient__username'
    ]
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'diagnosed_date'
    
    fieldsets = (
        ('Allergy Information', {
            'fields': (
                'medical_history', 'allergen',
                'allergy_type', 'severity'
            )
        }),
        ('Reaction Details', {
            'fields': ('reaction', 'diagnosed_date', 'notes')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def patient_name(self, obj):
        """Display patient's name"""
        return obj.medical_history.patient.get_full_name()
    patient_name.short_description = 'Patient'


@admin.register(Surgery)
class SurgeryAdmin(admin.ModelAdmin):
    """Admin interface for Surgeries"""
    list_display = [
        'procedure_name', 'patient_name',
        'surgery_date', 'surgeon', 'hospital'
    ]
    list_filter = ['surgery_date']
    search_fields = [
        'procedure_name', 'surgeon', 'hospital',
        'medical_history__patient__username'
    ]
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'surgery_date'
    
    fieldsets = (
        ('Surgery Information', {
            'fields': (
                'medical_history', 'procedure_name', 'surgery_date'
            )
        }),
        ('Healthcare Providers', {
            'fields': ('surgeon', 'hospital')
        }),
        ('Additional Information', {
            'fields': ('complications', 'notes')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def patient_name(self, obj):
        """Display patient's name"""
        return obj.medical_history.patient.get_full_name()
    patient_name.short_description = 'Patient'
