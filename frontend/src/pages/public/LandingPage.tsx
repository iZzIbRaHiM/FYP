/**
 * Landing Page - BITE AI Platform
 * Hero section, product explanation, CTA buttons
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  SparklesIcon,
  ShieldCheckIcon,
  ClockIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ComputerDesktopIcon,
  CpuChipIcon,
  DocumentCheckIcon,
} from '@heroicons/react/24/outline';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { PublicLayout } from '../../components/layout/PublicLayout';
import routes from '../../config/routes';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: SparklesIcon,
      title: 'AI-Powered Diagnosis',
      description: 'Advanced machine learning algorithms analyze dental X-rays with high accuracy',
      gradient: 'from-primary-500 to-secondary-500',
    },
    {
      icon: ShieldCheckIcon,
      title: 'HIPAA Compliant',
      description: 'Enterprise-grade security ensuring your medical data is always protected',
      gradient: 'from-secondary-500 to-purple-500',
    },
    {
      icon: ClockIcon,
      title: 'Instant Results',
      description: 'Get preliminary diagnosis results in seconds, not days',
      gradient: 'from-green-500 to-teal-500',
    },
    {
      icon: ChartBarIcon,
      title: 'Detailed Reports',
      description: 'Comprehensive diagnostic reports with visual explanations and recommendations',
      gradient: 'from-orange-500 to-red-500',
    },
  ];

  const stats = [
    { label: 'Accuracy Rate', value: '96.5%' },
    { label: 'Patients Served', value: '50K+' },
    { label: 'Dentists Network', value: '2,500+' },
    { label: 'Diagnoses Made', value: '100K+' },
  ];

  const benefits = [
    'Upload X-rays securely from anywhere',
    'AI analysis in under 30 seconds',
    'Expert dentist validation',
    'Book follow-up appointments',
    'Download detailed reports',
    '24/7 support available',
  ];

  return (
    <PublicLayout>
      <div className="min-h-screen bg-white dark:bg-gray-800 dark:bg-gray-900 transition-colors duration-200">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-cyan-50 to-secondary-50 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800 pt-20 pb-32 transition-colors duration-200">
        <div className="absolute inset-0 bg-grid-pattern opacity-5 dark:opacity-10" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-gray-800 dark:bg-gray-700 shadow-sm mb-6"
            >
              <SparklesIcon className="h-5 w-5 text-primary-500 dark:text-primary-400" />
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                AI-Powered Dental Diagnostics
              </span>
            </motion.div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 dark:text-white dark:text-white mb-6">
              Professional Dental Care
              <br />
              <span className="bg-gradient-to-r from-primary-600 to-secondary-600 dark:from-primary-400 dark:to-secondary-400 bg-clip-text text-transparent">
                Powered by AI
              </span>
            </h1>

            <p className="text-xl text-gray-600 dark:text-gray-300 dark:text-gray-300 max-w-3xl mx-auto mb-10">
              Upload your dental X-rays and receive instant AI-powered analysis,
              validated by expert dentists. Modern healthcare made simple and accessible.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                variant="primary"
                onClick={() => navigate(routes.public.signup)}
                rightIcon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                }
              >
                Get Started Free
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate(routes.public.about)}
              >
                Learn More
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16 max-w-4xl mx-auto">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.3 }}
                  className="text-center"
                >
                  <div className="text-3xl md:text-4xl font-bold text-primary-600 dark:text-primary-400">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400 mt-1">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              Why Choose BITE AI?
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Combining cutting-edge AI technology with expert dental care for accurate,
              fast, and reliable diagnostics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card hoverable padding="lg" className="h-full">
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4`}>
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300">
              Get your dental diagnosis in three simple steps
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Upload X-Ray', desc: 'Securely upload your dental X-ray image' },
              { step: '2', title: 'AI Analysis', desc: 'Our AI analyzes and detects potential issues' },
              { step: '3', title: 'Get Results', desc: 'Receive detailed report validated by dentists' },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="relative"
              >
                <Card padding="lg" className="text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-white">{item.step}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">{item.desc}</p>
                </Card>
                {index < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 w-8 h-0.5 bg-gradient-to-r from-primary-500 to-secondary-500" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
                Everything You Need for Modern Dental Care
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                BITE AI provides a complete platform for patients, dentists, and administrators
                to streamline dental diagnostics and care.
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <motion.div
                    key={benefit}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <CheckCircleIcon className="h-6 w-6 text-green-500 flex-shrink-0" />
                    <span className="text-gray-700">{benefit}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-gradient-to-br from-primary-50 to-secondary-50 p-8">
                <div className="grid grid-cols-2 gap-6">
                  {/* AI Analysis Card */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center mb-4">
                      <CpuChipIcon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">AI Analysis</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Advanced machine learning for accurate diagnostics</p>
                  </motion.div>

                  {/* Dental Imaging Card */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 }}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-secondary-500 to-secondary-600 flex items-center justify-center mb-4">
                      <ComputerDesktopIcon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Digital Platform</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Modern cloud-based dental care system</p>
                  </motion.div>

                  {/* Verified Results Card */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.4 }}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center mb-4">
                      <DocumentCheckIcon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Verified Results</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Validated by licensed dental professionals</p>
                  </motion.div>

                  {/* Security Card */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 }}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
                  >
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center mb-4">
                      <ShieldCheckIcon className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">HIPAA Secure</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Enterprise-grade security & compliance</p>
                  </motion.div>
                </div>

                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary-200 rounded-full filter blur-3xl opacity-30"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary-200 rounded-full filter blur-3xl opacity-30"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-secondary-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-bold text-white mb-6">
              Ready to Get Started?
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              Join thousands of patients and dentists using BITE AI for accurate dental diagnostics
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate(routes.public.signup)}
                className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold rounded-lg bg-white dark:bg-gray-800 text-primary-600 hover:bg-gray-50 dark:bg-gray-800 shadow-lg hover:shadow-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary-600"
              >
                Create Free Account
              </button>
              <button
                onClick={() => navigate(routes.public.contact)}
                className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold rounded-lg border-2 border-white text-white hover:bg-white dark:bg-gray-800 hover:text-primary-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary-600"
              >
                Contact Sales
              </button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
    </PublicLayout>
  );
};

export default LandingPage;

