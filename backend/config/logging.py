"""
Logging configuration for BITE AI.
Provides structured logging with proper formatters and handlers.
"""
import logging
import sys
from pathlib import Path


def get_logging_config(debug: bool = False, log_file: str = None):
    """
    Get logging configuration dictionary.
    
    Args:
        debug: Whether debug mode is enabled
        log_file: Optional path to log file
        
    Returns:
        Logging configuration dict
    """
    log_level = 'DEBUG' if debug else 'INFO'
    
    config = {
        'version': 1,
        'disable_existing_loggers': False,
        'formatters': {
            'verbose': {
                'format': '{levelname} {asctime} [{name}] {process:d} {thread:d} {message}',
                'style': '{',
                'datefmt': '%Y-%m-%d %H:%M:%S',
            },
            'simple': {
                'format': '{levelname} {asctime} {name} {message}',
                'style': '{',
                'datefmt': '%Y-%m-%d %H:%M:%S',
            },
            'json': {
                '()': 'pythonjsonlogger.jsonlogger.JsonFormatter',
                'format': '%(asctime)s %(name)s %(levelname)s %(message)s %(pathname)s %(lineno)d',
            },
        },
        'filters': {
            'require_debug_false': {
                '()': 'django.utils.log.RequireDebugFalse',
            },
            'require_debug_true': {
                '()': 'django.utils.log.RequireDebugTrue',
            },
        },
        'handlers': {
            'console': {
                'level': log_level,
                'class': 'logging.StreamHandler',
                'stream': sys.stdout,
                'formatter': 'verbose' if debug else 'simple',
            },
            'null': {
                'class': 'logging.NullHandler',
            },
        },
        'loggers': {
            'django': {
                'handlers': ['console'],
                'level': 'INFO',
                'propagate': False,
            },
            'django.request': {
                'handlers': ['console'],
                'level': 'ERROR',
                'propagate': False,
            },
            'django.security': {
                'handlers': ['console'],
                'level': 'WARNING',
                'propagate': False,
            },
            'django.db.backends': {
                'handlers': ['console'],
                'level': 'DEBUG' if debug else 'WARNING',
                'propagate': False,
            },
            'bite_ai': {
                'handlers': ['console'],
                'level': log_level,
                'propagate': False,
            },
            'apps': {
                'handlers': ['console'],
                'level': log_level,
                'propagate': False,
            },
            'celery': {
                'handlers': ['console'],
                'level': 'INFO',
                'propagate': False,
            },
        },
        'root': {
            'handlers': ['console'],
            'level': 'WARNING',
        },
    }
    
    # Add file handler if log_file specified
    if log_file:
        config['handlers']['file'] = {
            'level': log_level,
            'class': 'logging.handlers.RotatingFileHandler',
            'filename': log_file,
            'maxBytes': 10485760,  # 10MB
            'backupCount': 5,
            'formatter': 'verbose',
        }
        
        # Add file handler to all loggers
        for logger in config['loggers'].values():
            if 'handlers' in logger:
                logger['handlers'].append('file')
    
    return config


def setup_logging(debug: bool = False, log_file: str = None):
    """
    Set up logging configuration.
    
    Args:
        debug: Whether debug mode is enabled
        log_file: Optional path to log file
    """
    import logging.config
    
    config = get_logging_config(debug, log_file)
    logging.config.dictConfig(config)
    
    logger = logging.getLogger(__name__)
    logger.info("Logging configured successfully")
