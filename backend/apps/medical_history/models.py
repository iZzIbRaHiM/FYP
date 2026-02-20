"""
Medical History Models
Comprehensive patient medical history tracking
"""
from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone

User = get_user_model()


class MedicalHistory(models.Model):
    """
    Main medical history record for a patient.
    Contains comprehensive health information.
    """
    # Patient Information
    patient = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='medical_history',
        limit_choices_to={'role': 'patient'}
    )
    
    # Emergency Contact
    emergency_contact_name = models.CharField(max_length=255)
    emergency_contact_phone = models.CharField(max_length=20)
    emergency_contact_relationship = models.CharField(max_length=100)
    
    # Medical Information
    blood_type = models.CharField(
        max_length=10,
        choices=[
            ('A+', 'A Positive'),
            ('A-', 'A Negative'),
            ('B+', 'B Positive'),
            ('B-', 'B Negative'),
            ('AB+', 'AB Positive'),
            ('AB-', 'AB Negative'),
            ('O+', 'O Positive'),
            ('O-', 'O Negative'),
            ('Unknown', 'Unknown')
        ],
        default='Unknown'
    )
    
    # Vital Statistics
    height = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Height in cm'
    )
    weight = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Weight in kg'
    )
    
    # Habits
    smoking_status = models.CharField(
        max_length=20,
        choices=[
            ('never', 'Never Smoked'),
            ('former', 'Former Smoker'),
            ('current', 'Current Smoker')
        ],
        default='never'
    )
    smoking_frequency = models.CharField(
        max_length=100,
        blank=True,
        help_text='e.g., 1 pack per day'
    )
    
    alcohol_consumption = models.CharField(
        max_length=20,
        choices=[
            ('none', 'None'),
            ('occasional', 'Occasional'),
            ('moderate', 'Moderate'),
            ('heavy', 'Heavy')
        ],
        default='none'
    )
    
    # Dental Specific
    previous_dental_issues = models.TextField(
        blank=True,
        help_text='Previous dental problems or treatments'
    )
    dental_anxiety = models.BooleanField(
        default=False,
        help_text='Does patient experience dental anxiety?'
    )
    gum_bleeding = models.BooleanField(default=False)
    tooth_sensitivity = models.BooleanField(default=False)
    jaw_pain = models.BooleanField(default=False)
    grinding_teeth = models.BooleanField(default=False)
    
    # Pregnancy (if applicable)
    is_pregnant = models.BooleanField(
        default=False,
        help_text='Current pregnancy status'
    )
    pregnancy_trimester = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(3)]
    )
    
    # Additional Information
    additional_notes = models.TextField(
        blank=True,
        help_text='Any other relevant medical information'
    )
    
    # Metadata
    completed = models.BooleanField(
        default=False,
        help_text='Has the medical history form been completed?'
    )
    last_reviewed = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_medical_histories',
        limit_choices_to={'role': 'dentist'}
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Medical History'
        verbose_name_plural = 'Medical Histories'
        ordering = ['-updated_at']
    
    def __str__(self):
        return f"Medical History - {self.patient.get_full_name()}"
    
    def mark_reviewed(self, dentist):
        """Mark medical history as reviewed by a dentist"""
        self.last_reviewed = timezone.now()
        self.reviewed_by = dentist
        self.save()


class MedicalCondition(models.Model):
    """
    Medical conditions/diseases that the patient has or had.
    """
    medical_history = models.ForeignKey(
        MedicalHistory,
        on_delete=models.CASCADE,
        related_name='conditions'
    )
    
    name = models.CharField(max_length=255)
    diagnosed_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(
        default=True,
        help_text='Is this condition currently active?'
    )
    severity = models.CharField(
        max_length=20,
        choices=[
            ('mild', 'Mild'),
            ('moderate', 'Moderate'),
            ('severe', 'Severe')
        ],
        default='moderate'
    )
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Medical Condition'
        verbose_name_plural = 'Medical Conditions'
        ordering = ['-is_current', '-diagnosed_date']
    
    def __str__(self):
        status = "Current" if self.is_current else "Past"
        return f"{self.name} ({status})"


class Medication(models.Model):
    """
    Medications that the patient is currently taking or has taken.
    """
    medical_history = models.ForeignKey(
        MedicalHistory,
        on_delete=models.CASCADE,
        related_name='medications'
    )
    
    name = models.CharField(max_length=255)
    dosage = models.CharField(
        max_length=100,
        help_text='e.g., 500mg, 2 tablets'
    )
    frequency = models.CharField(
        max_length=100,
        help_text='e.g., twice daily, as needed'
    )
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(
        null=True,
        blank=True,
        help_text='Leave blank if still taking'
    )
    is_current = models.BooleanField(
        default=True,
        help_text='Is the patient currently taking this medication?'
    )
    prescribed_by = models.CharField(
        max_length=255,
        blank=True,
        help_text='Prescribing doctor name'
    )
    purpose = models.TextField(
        blank=True,
        help_text='What is this medication for?'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Medication'
        verbose_name_plural = 'Medications'
        ordering = ['-is_current', 'name']
    
    def __str__(self):
        status = "Current" if self.is_current else "Past"
        return f"{self.name} - {self.dosage} ({status})"


class Allergy(models.Model):
    """
    Allergies that the patient has.
    """
    medical_history = models.ForeignKey(
        MedicalHistory,
        on_delete=models.CASCADE,
        related_name='allergies'
    )
    
    allergen = models.CharField(
        max_length=255,
        help_text='What is the patient allergic to?'
    )
    allergy_type = models.CharField(
        max_length=20,
        choices=[
            ('drug', 'Drug/Medication'),
            ('food', 'Food'),
            ('environmental', 'Environmental'),
            ('material', 'Material (latex, metal, etc.)'),
            ('other', 'Other')
        ],
        default='other'
    )
    severity = models.CharField(
        max_length=20,
        choices=[
            ('mild', 'Mild'),
            ('moderate', 'Moderate'),
            ('severe', 'Severe'),
            ('life_threatening', 'Life Threatening')
        ],
        default='moderate'
    )
    reaction = models.TextField(
        help_text='Describe the allergic reaction'
    )
    diagnosed_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Allergy'
        verbose_name_plural = 'Allergies'
        ordering = ['-severity', 'allergen']
    
    def __str__(self):
        return f"{self.allergen} ({self.get_severity_display()})"


class Surgery(models.Model):
    """
    Previous surgeries the patient has had.
    """
    medical_history = models.ForeignKey(
        MedicalHistory,
        on_delete=models.CASCADE,
        related_name='surgeries'
    )
    
    procedure_name = models.CharField(max_length=255)
    surgery_date = models.DateField()
    surgeon = models.CharField(max_length=255, blank=True)
    hospital = models.CharField(max_length=255, blank=True)
    complications = models.TextField(
        blank=True,
        help_text='Any complications during or after surgery'
    )
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Surgery'
        verbose_name_plural = 'Surgeries'
        ordering = ['-surgery_date']
    
    def __str__(self):
        return f"{self.procedure_name} ({self.surgery_date.year})"
