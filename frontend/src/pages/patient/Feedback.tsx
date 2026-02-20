import React, { useState } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { TextArea } from '../../components/common/TextArea';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import clsx from 'clsx';

const Feedback: React.FC = () => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      toast.error('Please provide a rating');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/feedback/', {
        rating,
        comment,
      });
      toast.success('Thank you for your feedback!');
      setRating(0);
      setComment('');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const getRatingColor = (value: number) => {
    if (value <= 2) return 'text-red-500';
    if (value <= 3) return 'text-yellow-500';
    if (value <= 4) return 'text-blue-500';
    return 'text-green-500';
  };

  const getRatingLabel = (value: number) => {
    if (value === 0) return 'Select a rating';
    if (value <= 2) return 'Poor';
    if (value <= 3) return 'Average';
    if (value <= 4) return 'Good';
    return 'Excellent';
  };

  return (
    <DashboardLayout role="patient">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Share Your Feedback</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            Help us improve BITE AI by sharing your experience
          </p>
        </div>

        {/* Feedback Form */}
        <Card>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Rating Section */}
            <div className="text-center">
              <label className="block text-lg font-semibold text-gray-900 dark:text-white mb-4">
                How would you rate your overall experience?
              </label>
              <div className="flex justify-center space-x-2 mb-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    {star <= (hoverRating || rating) ? (
                      <StarIcon
                        className={clsx(
                          'h-12 w-12 transition-colors',
                          getRatingColor(hoverRating || rating)
                        )}
                      />
                    ) : (
                      <StarOutlineIcon className="h-12 w-12 text-gray-300" />
                    )}
                  </button>
                ))}
              </div>
              <p
                className={clsx(
                  'text-lg font-medium',
                  rating > 0 ? getRatingColor(rating) : 'text-gray-500'
                )}
              >
                {getRatingLabel(hoverRating || rating)}
              </p>
            </div>

            {/* Comment Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tell us more about your experience (Optional)
              </label>
              <TextArea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={6}
                placeholder="What did you like? What could we improve? Your feedback helps us serve you better."
              />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                {comment.length} / 1000 characters
              </p>
            </div>

            {/* Submit Button */}
            <Button type="submit" fullWidth size="lg" loading={submitting}>
              Submit Feedback
            </Button>
          </form>
        </Card>

        {/* Why Feedback Matters */}
        <Card className="bg-primary-50 border-primary-200">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Why Your Feedback Matters</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start">
              <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Helps us improve AI diagnostic accuracy</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Enables better user experience design</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Guides our development priorities</span>
            </li>
            <li className="flex items-start">
              <span className="inline-block w-1.5 h-1.5 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></span>
              <span>Ensures we meet patient and dentist needs</span>
            </li>
          </ul>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Feedback;

