"""
PDF generation utilities for diagnostic reports using WeasyPrint.
"""
from io import BytesIO
from django.template.loader import render_to_string
from django.conf import settings
import logging
import os
import platform

logger = logging.getLogger(__name__)

# Determine whether WeasyPrint should be enabled
# On Windows, WeasyPrint often requires external DLLs (gobject-2.0, pango, cairo).
# To provide a warning-free, risk-free default, we disable it on Windows unless explicitly enabled.
_WEASYPRINT_EXPLICIT_ENABLE = os.environ.get("BITEAI_ENABLE_WEASYPRINT", "false").lower() in {"1", "true", "yes"}
_IS_WINDOWS = platform.system().lower() == "windows"

WEASYPRINT_AVAILABLE = False

# Try to import WeasyPrint only when allowed
if _WEASYPRINT_EXPLICIT_ENABLE or not _IS_WINDOWS:
    try:
        from weasyprint import HTML, CSS
        from weasyprint.text.fonts import FontConfiguration
        WEASYPRINT_AVAILABLE = True
    except (ImportError, OSError) as e:
        # Downgrade to info and use ReportLab fallback without emitting warnings in logs
        logger.info(
            "WeasyPrint not available or not fully configured (%s). Falling back to basic PDF generation.",
            e,
        )

# Always import ReportLab fallback utilities
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors


def generate_report_pdf(report):
    """
    Generate a PDF from a DiagnosticReport instance.
    
    Args:
        report: DiagnosticReport instance
        
    Returns:
        BytesIO: PDF file content
    """
    if WEASYPRINT_AVAILABLE:
        return _generate_weasyprint_pdf(report)
    else:
        return _generate_reportlab_pdf(report)


def _generate_weasyprint_pdf(report):
    """Generate PDF using WeasyPrint (better quality but requires dependencies)."""
    try:
        # Prepare context for template
        context = {
            'report': report,
            'patient': report.patient,
            'dentist': report.dentist,
            'diagnoses': report.diagnoses.all(),
            'images': report.images.all(),
            'generated_date': report.created_at,
            'finalized_date': report.finalized_at,
            'clinic_name': report.dentist.profile.clinic_name if hasattr(report.dentist, 'profile') else 'BITE AI Clinic',
        }
        
        # Render HTML template
        html_string = render_to_string('reports/report_pdf_template.html', context)
        
        # Generate PDF
        font_config = FontConfiguration()
        pdf_file = BytesIO()
        
        HTML(string=html_string, base_url=settings.STATIC_ROOT).write_pdf(
            pdf_file,
            font_config=font_config,
            stylesheets=[CSS(string=get_pdf_styles())]
        )
        
        pdf_file.seek(0)
        logger.info(f"Generated PDF for report {report.id} using WeasyPrint")
        return pdf_file
        
    except Exception as e:
        logger.error(f"Error generating PDF for report {report.id}: {str(e)}")
        raise


def _generate_reportlab_pdf(report):
    """Generate PDF using ReportLab (simpler, no external dependencies)."""
    try:
        pdf_file = BytesIO()
        doc = SimpleDocTemplate(pdf_file, pagesize=letter)
        story = []
        styles = getSampleStyleSheet()
        
        # Title
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#2563eb'),
            spaceAfter=30,
        )
        story.append(Paragraph("BITE AI - Diagnostic Report", title_style))
        story.append(Spacer(1, 12))
        
        # Report Info
        info_data = [
            ["Report ID:", str(report.id)],
            ["Report Date:", str(report.report_date)],
            ["Patient:", report.patient.get_full_name()],
            ["Dentist:", f"Dr. {report.dentist.get_full_name()}"],
            ["Status:", report.get_status_display()],
        ]
        
        info_table = Table(info_data, colWidths=[2*inch, 4*inch])
        info_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ]))
        story.append(info_table)
        story.append(Spacer(1, 20))
        
        # Report Title and Summary
        story.append(Paragraph(f"<b>{report.report_title}</b>", styles['Heading2']))
        story.append(Paragraph(report.summary, styles['Normal']))
        story.append(Spacer(1, 20))
        
        # Clinical Impressions
        story.append(Paragraph("<b>Clinical Impressions</b>", styles['Heading2']))
        story.append(Paragraph(report.clinical_impressions, styles['Normal']))
        story.append(Spacer(1, 20))
        
        # Treatment Recommendations
        story.append(Paragraph("<b>Treatment Recommendations</b>", styles['Heading2']))
        story.append(Paragraph(report.treatment_recommendations, styles['Normal']))
        story.append(Spacer(1, 20))
        
        # Build PDF
        doc.build(story)
        pdf_file.seek(0)
        
        logger.info(f"Generated PDF for report {report.id} using ReportLab")
        return pdf_file
        
    except Exception as e:
        logger.error(f"Error generating PDF for report {report.id}: {str(e)}")
        raise


def get_pdf_styles():
    """
    Get CSS styles for PDF generation.
    
    Returns:
        str: CSS styles
    """
    return """
        @page {
            size: A4;
            margin: 2.5cm;
            @top-center {
                content: "BITE AI - Diagnostic Report";
                font-size: 10pt;
                color: #666;
            }
            @bottom-center {
                content: "Page " counter(page) " of " counter(pages);
                font-size: 9pt;
                color: #666;
            }
        }
        
        body {
            font-family: 'Arial', 'Helvetica', sans-serif;
            font-size: 11pt;
            line-height: 1.6;
            color: #333;
        }
        
        h1 {
            color: #2563eb;
            font-size: 24pt;
            margin-bottom: 20pt;
            border-bottom: 3pt solid #2563eb;
            padding-bottom: 10pt;
        }
        
        h2 {
            color: #1e40af;
            font-size: 16pt;
            margin-top: 20pt;
            margin-bottom: 10pt;
            border-bottom: 1pt solid #e5e7eb;
            padding-bottom: 5pt;
        }
        
        h3 {
            color: #374151;
            font-size: 13pt;
            margin-top: 15pt;
            margin-bottom: 8pt;
        }
        
        .header {
            margin-bottom: 30pt;
        }
        
        .logo {
            font-size: 18pt;
            font-weight: bold;
            color: #2563eb;
            margin-bottom: 10pt;
        }
        
        .report-info {
            background-color: #f3f4f6;
            padding: 15pt;
            border-radius: 5pt;
            margin-bottom: 20pt;
        }
        
        .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8pt;
        }
        
        .info-label {
            font-weight: bold;
            color: #6b7280;
        }
        
        .info-value {
            color: #111827;
        }
        
        .section {
            margin-bottom: 25pt;
            page-break-inside: avoid;
        }
        
        .diagnosis-item {
            background-color: #fef3c7;
            padding: 12pt;
            margin-bottom: 12pt;
            border-left: 4pt solid #f59e0b;
            border-radius: 3pt;
        }
        
        .diagnosis-primary {
            font-weight: bold;
            font-size: 12pt;
            color: #92400e;
            margin-bottom: 8pt;
        }
        
        .diagnosis-confidence {
            color: #78350f;
            font-size: 10pt;
        }
        
        .findings {
            background-color: #f9fafb;
            padding: 12pt;
            border-left: 4pt solid #6b7280;
            margin: 10pt 0;
        }
        
        .recommendations {
            background-color: #dbeafe;
            padding: 12pt;
            border-left: 4pt solid #2563eb;
            margin: 10pt 0;
        }
        
        .severity-normal {
            color: #059669;
            font-weight: bold;
        }
        
        .severity-mild {
            color: #d97706;
            font-weight: bold;
        }
        
        .severity-moderate {
            color: #dc2626;
            font-weight: bold;
        }
        
        .severity-severe {
            color: #991b1b;
            font-weight: bold;
        }
        
        .footer {
            margin-top: 30pt;
            padding-top: 15pt;
            border-top: 1pt solid #e5e7eb;
            font-size: 9pt;
            color: #6b7280;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 15pt 0;
        }
        
        th {
            background-color: #f3f4f6;
            padding: 10pt;
            text-align: left;
            font-weight: bold;
            border-bottom: 2pt solid #d1d5db;
        }
        
        td {
            padding: 8pt;
            border-bottom: 1pt solid #e5e7eb;
        }
        
        .signature-section {
            margin-top: 40pt;
            page-break-inside: avoid;
        }
        
        .signature-line {
            border-top: 1pt solid #000;
            width: 200pt;
            margin-top: 30pt;
        }
        
        .watermark {
            position: fixed;
            bottom: 10%;
            right: 5%;
            opacity: 0.1;
            font-size: 72pt;
            color: #2563eb;
            transform: rotate(-45deg);
            z-index: -1;
        }
    """


def generate_consultation_note_pdf(consultation_note):
    """
    Generate a PDF from a ConsultationNote instance.
    
    Args:
        consultation_note: ConsultationNote instance
        
    Returns:
        BytesIO: PDF file content
    """
    if WEASYPRINT_AVAILABLE:
        try:
            context = {
                'note': consultation_note,
                'patient': consultation_note.patient,
                'dentist': consultation_note.dentist,
                'appointment': consultation_note.appointment,
                'treatment_items': consultation_note.treatment_items.all(),
                'generated_date': consultation_note.created_at,
            }
            
            html_string = render_to_string('appointments/consultation_pdf_template.html', context)
            
            font_config = FontConfiguration()
            pdf_file = BytesIO()
            
            HTML(string=html_string, base_url=settings.STATIC_ROOT).write_pdf(
                pdf_file,
                font_config=font_config,
                stylesheets=[CSS(string=get_pdf_styles())]
            )
            
            pdf_file.seek(0)
            logger.info(f"Generated PDF for consultation note {consultation_note.id} using WeasyPrint")
            return pdf_file
            
        except Exception as e:
            logger.error(f"Error generating PDF for consultation note {consultation_note.id}: {str(e)}")
            raise
    else:
        # Minimal ReportLab fallback for consultation notes to avoid external dependencies
        try:
            pdf_file = BytesIO()
            doc = SimpleDocTemplate(pdf_file, pagesize=A4)
            story = []
            styles = getSampleStyleSheet()

            title_style = ParagraphStyle(
                'ConsultationTitle',
                parent=styles['Heading1'],
                fontSize=20,
                textColor=colors.HexColor('#2563eb'),
                spaceAfter=20,
            )
            story.append(Paragraph("BITE AI - Consultation Note", title_style))
            story.append(Spacer(1, 12))

            info_data = [
                ["Note ID:", str(consultation_note.id)],
                ["Date:", str(consultation_note.created_at)],
                ["Patient:", consultation_note.patient.get_full_name()],
                ["Dentist:", f"Dr. {consultation_note.dentist.get_full_name()}"],
            ]
            info_table = Table(info_data, colWidths=[2*inch, 4*inch])
            info_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.lightgrey),
                ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 10),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
                ('GRID', (0, 0), (-1, -1), 1, colors.grey),
            ]))
            story.append(info_table)
            story.append(Spacer(1, 20))

            story.append(Paragraph("<b>Summary</b>", styles['Heading2']))
            story.append(Paragraph(getattr(consultation_note, 'summary', '') or '', styles['Normal']))
            story.append(Spacer(1, 12))

            story.append(Paragraph("<b>Treatment Items</b>", styles['Heading2']))
            for item in consultation_note.treatment_items.all():
                story.append(Paragraph(f"- {getattr(item, 'description', str(item))}", styles['Normal']))

            doc.build(story)
            pdf_file.seek(0)

            logger.info(f"Generated PDF for consultation note {consultation_note.id} using ReportLab")
            return pdf_file
        except Exception as e:
            logger.error(f"Error generating PDF for consultation note {consultation_note.id}: {str(e)}")
            raise
