import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ImageUploader } from '../../components/features/ImageUploader';
import Card from '../../components/common/Card';
import { TextArea } from '../../components/common/TextArea';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { CheckCircleIcon } from '@heroicons/react/24/outline';

const UploadImage: React.FC = () => {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [notes, setNotes] = useState('');
  const [uploadedImage, setUploadedImage] = useState<any>(null);

  const handleUpload = async (file: File) => {
    try {
      setUploading(true);

      // Upload image
      const uploadResponse = await api.uploadImage(file, {
        description: notes,
        image_type: 'xray',
      });

      setUploadedImage(uploadResponse.image);
      toast.success('Image uploaded successfully!');

      // For now, just show success and redirect to reports page
      setTimeout(() => {
        navigate('/patient/reports');
      }, 2000);
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.error || error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout role="patient">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Upload Dental X-Ray</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Upload your dental X-ray image for AI-powered analysis
          </p>
        </div>

        {!uploadedImage ? (
          <>
            {/* Upload Instructions */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Before You Upload
              </h2>
              <ul className="space-y-2 text-gray-600 dark:text-gray-300">
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Ensure the X-ray image is clear and well-lit</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>Supported formats: JPEG, PNG (Max 10MB)</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>
                    AI analysis typically takes 1-2 minutes, followed by dentist validation
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                  <span>You'll receive a notification when your report is ready</span>
                </li>
              </ul>
            </Card>

            {/* Image Uploader */}
            <Card>
              <ImageUploader onUpload={handleUpload} loading={uploading} />
            </Card>

            {/* Additional Notes */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Additional Notes (Optional)
              </h2>
              <TextArea
                placeholder="Add any symptoms, concerns, or relevant information..."
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Card>
          </>
        ) : (
          <>
            {/* Upload Success */}
            <Card>
              <div className="text-center py-8">
                <div className="inline-flex p-4 bg-green-100 dark:bg-green-900/30 rounded-full mb-4">
                  <CheckCircleIcon className="h-12 w-12 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                  Upload Successful!
                </h3>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  Your image has been uploaded successfully. Redirecting to your reports...
                </p>
              </div>
            </Card>

            {/* What Happens Next */}
            <Card>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">What Happens Next?</h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-semibold">
                    1
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">AI Analysis</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      Our AI examines your X-ray for potential issues
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-semibold">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Dentist Validation</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      A licensed dentist reviews and validates the AI findings
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center font-semibold">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Report Ready</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      You'll receive a comprehensive diagnostic report
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </>
        )}
      </div>

      <style>{`
        @keyframes progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .animate-progress {
          animation: progress 2s ease-in-out infinite;
        }
      `}</style>
    </DashboardLayout>
  );
};

export default UploadImage;

