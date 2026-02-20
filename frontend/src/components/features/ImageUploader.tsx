import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import Button from '../common/Button';

interface ImageUploaderProps {
  onUpload: (file: File) => void;
  maxSize?: number; // in MB
  accept?: string[];
  loading?: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  onUpload,
  maxSize = 10,
  accept = ['image/jpeg', 'image/png', 'image/jpg'],
  loading = false,
}) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    maxSize: maxSize * 1024 * 1024,
    maxFiles: 1,
    multiple: false,
    disabled: loading,
  } as any);

  const handleUpload = () => {
    if (selectedFile) {
      onUpload(selectedFile);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setSelectedFile(null);
  };

  return (
    <div className="w-full">
      {!preview ? (
        <div
          {...getRootProps()}
          className={clsx(
            'border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors',
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400 bg-gray-50',
            loading && 'opacity-50 cursor-not-allowed'
          )}
        >
          <input {...getInputProps() as any} />
          <PhotoIcon className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <p className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {isDragActive ? 'Drop the image here' : 'Upload Dental X-Ray'}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Drag and drop your dental X-ray image here, or click to browse
          </p>
          <p className="text-xs text-gray-400">
            Supported formats: JPEG, PNG (Max {maxSize}MB)
          </p>
          {fileRejections.length > 0 && (
            <div className="mt-4 text-sm text-red-600">
              {fileRejections[0].errors[0].message}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-auto max-h-96 object-contain bg-gray-50 dark:bg-gray-800"
            />
            <button
              onClick={handleRemove}
              className="absolute top-2 right-2 p-2 bg-white dark:bg-gray-800 rounded-full shadow-lg hover:bg-gray-100 transition-colors"
            >
              <XMarkIcon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
            </button>
          </div>
          
          {selectedFile && (
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <Button
                onClick={handleUpload}
                loading={loading}
                disabled={loading}
              >
                Upload & Analyze
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

