"""
Base models for BITE AI application.
Provides abstract base classes for common model patterns.
"""
from typing import Any
from django.db import models
from django.utils import timezone
import uuid


class TimeStampedModel(models.Model):
    """
    Abstract base model that provides self-updating timestamp fields.
    
    Attributes:
        created_at: DateTime when the record was created
        updated_at: DateTime when the record was last updated
    """
    created_at = models.DateTimeField(
        auto_now_add=True,
        editable=False,
        help_text="Timestamp when the record was created"
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Timestamp when the record was last updated"
    )
    
    class Meta:
        abstract = True
        ordering = ['-created_at']


class UUIDModel(models.Model):
    """
    Abstract base model that uses UUID as primary key.
    
    Provides better security and prevents enumeration attacks.
    
    Attributes:
        id: UUID primary key
    """
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
        help_text="Unique identifier for this record"
    )
    
    class Meta:
        abstract = True


class BaseModel(UUIDModel, TimeStampedModel):
    """
    Combined base model with UUID primary key and timestamps.
    
    This should be used as the base for most models in the application.
    Provides:
    - UUID primary key
    - created_at timestamp
    - updated_at timestamp
    """
    
    class Meta:
        abstract = True


class SoftDeleteModel(models.Model):
    """
    Abstract base model that provides soft delete functionality.
    
    Instead of actually deleting records, they are marked as deleted
    and filtered out from normal querysets.
    
    Attributes:
        is_deleted: Boolean flag indicating if record is deleted
        deleted_at: DateTime when the record was deleted
        deleted_by: User who deleted the record (if applicable)
    """
    is_deleted = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Indicates if this record has been soft-deleted"
    )
    deleted_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Timestamp when the record was deleted"
    )
    
    class Meta:
        abstract = True
    
    def delete(self, using: Any = None, keep_parents: bool = False) -> tuple:
        """
        Soft delete the record instead of actually deleting it.
        
        Args:
            using: Database alias to use
            keep_parents: Whether to keep parent records
            
        Returns:
            Tuple of (number of objects marked as deleted, dict of deletions)
        """
        self.is_deleted = True
        self.deleted_at = timezone.now()
        self.save(using=using)
        return (1, {self._meta.label: 1})
    
    def hard_delete(self, using: Any = None, keep_parents: bool = False) -> tuple:
        """
        Actually delete the record from the database.
        
        Args:
            using: Database alias to use
            keep_parents: Whether to keep parent records
            
        Returns:
            Tuple of (number of objects deleted, dict of deletions)
        """
        return super().delete(using=using, keep_parents=keep_parents)
    
    def restore(self) -> None:
        """Restore a soft-deleted record."""
        self.is_deleted = False
        self.deleted_at = None
        self.save()


class SoftDeleteManager(models.Manager):
    """
    Manager that excludes soft-deleted records from querysets.
    """
    
    def get_queryset(self):
        """Return queryset excluding soft-deleted records."""
        return super().get_queryset().filter(is_deleted=False)
    
    def all_with_deleted(self):
        """Return queryset including soft-deleted records."""
        return super().get_queryset()
    
    def deleted_only(self):
        """Return only soft-deleted records."""
        return super().get_queryset().filter(is_deleted=True)


class PublishableModel(models.Model):
    """
    Abstract base model for content that can be published/unpublished.
    
    Attributes:
        is_published: Boolean flag indicating if content is published
        published_at: DateTime when the content was published
    """
    is_published = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Indicates if this content is published"
    )
    published_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text="Timestamp when the content was published"
    )
    
    class Meta:
        abstract = True
    
    def publish(self) -> None:
        """Publish the content."""
        self.is_published = True
        self.published_at = timezone.now()
        self.save()
    
    def unpublish(self) -> None:
        """Unpublish the content."""
        self.is_published = False
        self.save()


class OrderedModel(models.Model):
    """
    Abstract base model for content that has an order.
    
    Attributes:
        order: Integer field for ordering
    """
    order = models.IntegerField(
        default=0,
        db_index=True,
        help_text="Order position of this item"
    )
    
    class Meta:
        abstract = True
        ordering = ['order']
