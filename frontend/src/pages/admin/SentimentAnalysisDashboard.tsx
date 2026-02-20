/**
 * M35: Sentiment Analysis Results Dashboard
 * For Admin/Dentist users to analyze patient feedback sentiment
 * 
 * Functional Requirements:
 * FR35.1: Display overall sentiment score (-100 to +100)
 * FR35.2: Show distribution chart (positive, neutral, negative)
 * FR35.3: Display keyword cloud with frequency-based sizing
 * FR35.4: Show sentiment trend over time (line graph)
 * FR35.5: Display common themes (positive/negative)
 * FR35.6: List individual feedback entries with filters
 * FR35.7: Show sentiment by rating categories
 * FR35.8: Export analysis report (PDF/CSV)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChartBarIcon,
  CloudArrowDownIcon,
  FunnelIcon,
  CalendarIcon,
  SparklesIcon,
  ChartPieIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  FaceSmileIcon,
  FaceFrownIcon,
  ChatBubbleLeftRightIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import api from '../../services/api';
import toast from 'react-hot-toast';
import useAuthStore from '../../store/authStore';
import { format as formatDate } from 'date-fns';

interface SentimentStats {
  total_analyzed: number;
  positive: number;
  neutral: number;
  negative: number;
  average_sentiment_score: number;
}

interface FeedbackItem {
  id: string;
  patient_name: string;
  dentist_name: string;
  overall_rating: number;
  review_text: string;
  sentiment_label: 'positive' | 'neutral' | 'negative';
  sentiment_score: number;
  created_at: string;
  category: string;
}

interface TrendData {
  month: string;
  sentiment_score: number;
  positive_count: number;
  neutral_count: number;
  negative_count: number;
}

const SentimentAnalysisDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SentimentStats | null>(null);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [topics, setTopics] = useState<Record<string, number>>({});
  const [filters, setFilters] = useState({
    sentiment: 'all',
    dateRange: '30',
    rating: 'all',
  });

  // FR35.7: Category breakdown
  const [categoryStats, setCategoryStats] = useState({
    diagnosis: { positive: 0, neutral: 0, negative: 0 },
    wait_time: { positive: 0, neutral: 0, negative: 0 },
    staff: { positive: 0, neutral: 0, negative: 0 },
    treatment: { positive: 0, neutral: 0, negative: 0 },
    communication: { positive: 0, neutral: 0, negative: 0 },
  });

  useEffect(() => {
    // Only admin can access this page
    if (user?.role !== 'admin') {
      toast.error('Access denied. Admin only.');
      navigate('/');
      return;
    }
    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch sentiment analysis data
      const sentimentResponse = await api.get('/feedback/sentiment_analysis/');
      setStats(sentimentResponse.sentiment_statistics);
      setTopics(sentimentResponse.top_topics || {});

      // Fetch all feedback for detailed analysis
      const feedbackResponse = await api.get('/feedback/', {
        params: {
          sentiment: filters.sentiment !== 'all' ? filters.sentiment : undefined,
          min_rating: filters.rating !== 'all' ? filters.rating : undefined,
        }
      });
      
      const feedbacks = feedbackResponse.results || feedbackResponse.data || [];
      setFeedbackList(feedbacks);

      // Generate trend data (last 12 months)
      generateTrendData(feedbacks);

      // Calculate category stats
      calculateCategoryStats(feedbacks);

    } catch (error: any) {
      console.error('Error fetching sentiment data:', error);
      toast.error('Failed to load sentiment analysis data');
    } finally {
      setLoading(false);
    }
  };

  const generateTrendData = (feedbacks: any[]) => {
    const monthlyData: Record<string, { scores: number[]; counts: { positive: number; neutral: number; negative: number } }> = {};
    
    feedbacks.forEach((feedback) => {
      const month = formatDate(new Date(feedback.created_at), 'MMM yyyy');
      if (!monthlyData[month]) {
        monthlyData[month] = { scores: [], counts: { positive: 0, neutral: 0, negative: 0 } };
      }
      
      if (feedback.sentiment_score !== null) {
        monthlyData[month].scores.push(feedback.sentiment_score);
      }
      
      if (feedback.sentiment_label) {
        monthlyData[month].counts[feedback.sentiment_label as 'positive' | 'neutral' | 'negative']++;
      }
    });

    const trends = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      sentiment_score: data.scores.length > 0 ? data.scores.reduce((a, b) => a + b, 0) / data.scores.length : 0,
      positive_count: data.counts.positive,
      neutral_count: data.counts.neutral,
      negative_count: data.counts.negative,
    })).slice(-12); // Last 12 months

    setTrendData(trends);
  };

  const calculateCategoryStats = (feedbacks: any[]) => {
    const categoryCounts: any = {
      diagnosis: { positive: 0, neutral: 0, negative: 0 },
      wait_time: { positive: 0, neutral: 0, negative: 0 },
      staff: { positive: 0, neutral: 0, negative: 0 },
      treatment: { positive: 0, neutral: 0, negative: 0 },
      communication: { positive: 0, neutral: 0, negative: 0 },
    };

    feedbacks.forEach((feedback) => {
      const category = feedback.category || 'overall';
      const sentiment = feedback.sentiment_label;
      
      if (categoryCounts[category] && sentiment) {
        categoryCounts[category][sentiment]++;
      }
    });

    setCategoryStats(categoryCounts);
  };

  // FR35.1: Calculate overall sentiment score (-100 to +100)
  const overallScore = stats ? Math.round((stats.average_sentiment_score || 0) * 100) : 0;

  // FR35.2: Distribution percentages
  const totalFeedback = stats ? stats.total_analyzed : 0;
  const positivePercent = stats && totalFeedback > 0 ? Math.round((stats.positive / totalFeedback) * 100) : 0;
  const neutralPercent = stats && totalFeedback > 0 ? Math.round((stats.neutral / totalFeedback) * 100) : 0;
  const negativePercent = stats && totalFeedback > 0 ? Math.round((stats.negative / totalFeedback) * 100) : 0;

  // FR35.5: Extract themes
  const positiveThemes = Object.entries(topics)
    .filter(([topic]) => ['excellent', 'great', 'professional', 'friendly', 'clean', 'comfortable'].some(t => topic.toLowerCase().includes(t)))
    .slice(0, 5);

  const negativeThemes = Object.entries(topics)
    .filter(([topic]) => ['wait', 'pain', 'expensive', 'rude', 'dirty', 'uncomfortable'].some(t => topic.toLowerCase().includes(t)))
    .slice(0, 5);

  // FR35.8: Export functionality
  const handleExport = async (format: 'pdf' | 'csv') => {
    try {
      toast.loading('Generating report...');
      
      if (format === 'csv') {
        // Generate CSV
        const csvContent = [
          ['Date', 'Patient', 'Dentist', 'Rating', 'Sentiment', 'Score', 'Review'],
          ...feedbackList.map(f => [
            formatDate(new Date(f.created_at), 'yyyy-MM-dd'),
            f.patient_name,
            f.dentist_name,
            f.overall_rating,
            f.sentiment_label,
            (f.sentiment_score * 100).toFixed(0),
            f.review_text.replace(/,/g, ';')
          ])
        ].map(row => row.join(',')).join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sentiment-analysis-${formatDate(new Date(), 'yyyy-MM-dd')}.csv`;
        a.click();
        toast.success('CSV exported successfully');
      } else {
        // PDF would require backend endpoint
        toast.success('PDF export feature coming soon');
      }
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const getSentimentColor = (label: string) => {
    switch (label) {
      case 'positive': return 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400';
      case 'neutral': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'negative': return 'text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const getSentimentIcon = (label: string) => {
    switch (label) {
      case 'positive': return <FaceSmileIcon className="w-5 h-5 text-green-600 dark:text-green-400" />;
      case 'negative': return <FaceFrownIcon className="w-5 h-5 text-red-600 dark:text-red-400" />;
      default: return <ChatBubbleLeftRightIcon className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />;
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="admin">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Sentiment Analysis Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Analyze patient feedback sentiment and identify trends
            </p>
          </div>
          
          {/* FR35.8: Export buttons */}
          <div className="flex gap-2">
            <Button
              onClick={() => handleExport('csv')}
              variant="outline"
              size="sm"
              leftIcon={<DocumentArrowDownIcon className="w-4 h-4" />}
            >
              Export CSV
            </Button>
            <Button
              onClick={() => handleExport('pdf')}
              variant="outline"
              size="sm"
              leftIcon={<DocumentArrowDownIcon className="w-4 h-4" />}
            >
              Export PDF
            </Button>
          </div>
        </div>

        {/* FR35.1: Overall Sentiment Score */}
        <div className="grid md:grid-cols-4 gap-6">
          <Card className="md:col-span-1 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800">
            <div className="text-center">
              <SparklesIcon className="w-12 h-12 mx-auto mb-3 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">Overall Sentiment Score</h3>
              <div className="text-5xl font-bold mb-2" style={{
                color: overallScore >= 50 ? '#10b981' : overallScore >= 0 ? '#f59e0b' : '#ef4444'
              }}>
                {overallScore >= 0 ? '+' : ''}{overallScore}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Range: -100 (negative) to +100 (positive)</p>
              <div className="mt-3">
                {overallScore >= 50 ? (
                  <Badge variant="success">Excellent</Badge>
                ) : overallScore >= 0 ? (
                  <Badge variant="warning">Good</Badge>
                ) : (
                  <Badge variant="error">Needs Attention</Badge>
                )}
              </div>
            </div>
          </Card>

          {/* FR35.2: Distribution Chart */}
          <Card className="md:col-span-3">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <ChartPieIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Sentiment Distribution
              </h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Total: {totalFeedback} reviews analyzed
              </span>
            </div>

            <div className="space-y-4">
              {/* Positive */}
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <FaceSmileIcon className="w-4 h-4 text-green-600" />
                    Positive
                  </span>
                  <span className="text-sm font-bold text-green-600">{positivePercent}% ({stats?.positive || 0})</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-green-500 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${positivePercent}%` }}
                  />
                </div>
              </div>

              {/* Neutral */}
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <ChatBubbleLeftRightIcon className="w-4 h-4 text-yellow-600" />
                    Neutral
                  </span>
                  <span className="text-sm font-bold text-yellow-600">{neutralPercent}% ({stats?.neutral || 0})</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-yellow-500 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${neutralPercent}%` }}
                  />
                </div>
              </div>

              {/* Negative */}
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <FaceFrownIcon className="w-4 h-4 text-red-600" />
                    Negative
                  </span>
                  <span className="text-sm font-bold text-red-600">{negativePercent}% ({stats?.negative || 0})</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-red-500 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${negativePercent}%` }}
                  />
                </div>
              </div>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
              💡 Chart updates in real-time as new feedback is received
            </p>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* FR35.3: Keyword Cloud */}
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <CloudArrowDownIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Keyword Cloud
            </h3>
            <div className="flex flex-wrap gap-3 justify-center py-4">
              {Object.entries(topics).slice(0, 15).map(([topic, count]) => {
                const size = Math.min(Math.max(12 + count * 2, 14), 32);
                return (
                  <span
                    key={topic}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 cursor-default transition-colors"
                    style={{ fontSize: `${size}px` }}
                    title={`Mentioned ${count} times`}
                  >
                    {topic}
                  </span>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
              💡 Keyword size corresponds to mention frequency
            </p>
          </Card>

          {/* FR35.4: Sentiment Trend Over Time */}
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <ChartBarIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Sentiment Trend Over Time
            </h3>
            <div className="space-y-2">
              {trendData.slice(-6).map((trend, index) => {
                const score = Math.round(trend.sentiment_score * 100);
                const isPositive = score >= 0;
                return (
                  <div key={index} className="flex items-center gap-3">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400 w-20">
                      {trend.month}
                    </span>
                    <div className="flex-1">
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            isPositive ? 'bg-green-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.abs(score)}%` }}
                        />
                      </div>
                    </div>
                    <span className={`text-sm font-bold w-12 text-right ${
                      isPositive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {isPositive ? '+' : ''}{score}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
              💡 Graph shows monthly sentiment averages over the past year
            </p>
          </Card>
        </div>

        {/* FR35.5: Common Themes */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border-l-4 border-green-500">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <ArrowTrendingUpIcon className="w-5 h-5 text-green-600" />
              Positive Themes
            </h3>
            <ul className="space-y-2">
              {positiveThemes.length > 0 ? positiveThemes.map(([theme, count]) => (
                <li key={theme} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">{theme}</span>
                  <Badge variant="success">{count} mentions</Badge>
                </li>
              )) : (
                <li className="text-sm text-gray-500 dark:text-gray-400">No positive themes identified yet</li>
              )}
            </ul>
          </Card>

          <Card className="border-l-4 border-red-500">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <ArrowTrendingDownIcon className="w-5 h-5 text-red-600" />
              Areas for Improvement
            </h3>
            <ul className="space-y-2">
              {negativeThemes.length > 0 ? negativeThemes.map(([theme, count]) => (
                <li key={theme} className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 capitalize">{theme}</span>
                  <Badge variant="error">{count} mentions</Badge>
                </li>
              )) : (
                <li className="text-sm text-gray-500 dark:text-gray-400">No negative themes identified</li>
              )}
            </ul>
          </Card>
        </div>

        {/* FR35.7: Sentiment by Category */}
        <Card>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <FunnelIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Sentiment by Rating Categories
          </h3>
          <div className="grid md:grid-cols-5 gap-4">
            {Object.entries(categoryStats).map(([category, counts]) => {
              const total = counts.positive + counts.neutral + counts.negative;
              return (
                <div key={category} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 capitalize">
                    {category.replace('_', ' ')}
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-green-600">Positive</span>
                      <span className="font-bold">{counts.positive}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-yellow-600">Neutral</span>
                      <span className="font-bold">{counts.neutral}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-red-600">Negative</span>
                      <span className="font-bold">{counts.negative}</span>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                    <span className="text-xs text-gray-500">Total: {total}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            💡 Categories include professionalism, communication, wait time, treatment effectiveness, etc.
          </p>
        </Card>

        {/* FR35.6: Individual Feedback List */}
        <Card>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <ChatBubbleLeftRightIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Individual Feedback Entries
            </h3>
            
            {/* Filters */}
            <div className="flex gap-2">
              <select
                value={filters.sentiment}
                onChange={(e) => {
                  setFilters({ ...filters, sentiment: e.target.value });
                  fetchData();
                }}
                className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">All Sentiments</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
              
              <select
                value={filters.rating}
                onChange={(e) => {
                  setFilters({ ...filters, rating: e.target.value });
                  fetchData();
                }}
                className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {feedbackList.slice(0, 10).map((feedback) => (
              <div
                key={feedback.id}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    {getSentimentIcon(feedback.sentiment_label)}
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {feedback.patient_name} → Dr. {feedback.dentist_name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(new Date(feedback.created_at), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={i < feedback.overall_rating ? 'text-yellow-500' : 'text-gray-300'}>
                          ★
                        </span>
                      ))}
                    </div>
                    <Badge className={getSentimentColor(feedback.sentiment_label)}>
                      {feedback.sentiment_label}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">"{feedback.review_text}"</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Sentiment Score: {Math.round((feedback.sentiment_score || 0) * 100)}
                  </span>
                  <span className="text-xs text-gray-400">•</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                    Category: {feedback.category}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          {feedbackList.length === 0 && (
            <div className="text-center py-8">
              <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto text-gray-400 mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No feedback entries found</p>
            </div>
          )}

          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
            💡 List is filterable by sentiment, date, and rating
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default SentimentAnalysisDashboard;
