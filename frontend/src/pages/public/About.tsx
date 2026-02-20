import React from 'react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { motion } from 'framer-motion';
import {
  UserGroupIcon,
  ShieldCheckIcon,
  BeakerIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';

const About: React.FC = () => {
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 },
  };

  const features = [
    {
      icon: BeakerIcon,
      title: 'AI-Powered Diagnostics',
      description:
        'Our advanced machine learning models analyze dental X-rays with precision, detecting cavities, fractures, and other conditions.',
    },
    {
      icon: ShieldCheckIcon,
      title: 'Dentist Validation',
      description:
        'Every AI diagnosis is reviewed and validated by licensed dentists, ensuring the highest standard of care.',
    },
    {
      icon: ChartBarIcon,
      title: 'Transparent Analytics',
      description:
        'We provide visual explanations and confidence scores for every diagnosis, making AI decisions understandable.',
    },
    {
      icon: UserGroupIcon,
      title: 'Patient-Centered Care',
      description:
        'Easy access to reports, appointments, and communication with your dental care team, all in one place.',
    },
  ];

  return (
    <PublicLayout>
      <div className="bg-white dark:bg-gray-800">
        {/* Hero Section */}
        <section className="relative py-20 bg-gradient-to-br from-primary-50 to-secondary-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeIn} className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6">
                About BITE AI
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Revolutionizing dental diagnostics through artificial intelligence,
                making accurate and accessible dental care available to everyone.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Our Mission</h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                At BITE AI, we believe everyone deserves access to high-quality dental care.
                Our mission is to empower patients and dentists with cutting-edge AI technology
                that improves diagnostic accuracy, speeds up treatment planning, and enhances
                patient outcomes.
              </p>
              <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                We combine the power of artificial intelligence with the expertise of licensed
                dentists to create a platform that is both innovative and trustworthy.
              </p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                What Makes Us Different
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300">
                Built with transparency, accuracy, and patient care at the core
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-primary-100 rounded-lg">
                        <feature.icon className="h-8 w-8 text-primary-600" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Transparency Section */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-br from-primary-500 to-secondary-500 rounded-2xl p-12 text-white">
              <div className="max-w-3xl mx-auto text-center">
                <h2 className="text-3xl font-bold mb-6">Commitment to AI Transparency</h2>
                <p className="text-lg mb-8 opacity-90">
                  We believe AI should be explainable. Every diagnosis comes with visual heatmaps,
                  confidence scores, and natural language explanations. You'll always understand
                  why our AI made a particular recommendation.
                </p>
                <div className="flex flex-wrap justify-center gap-6">
                  <div className="bg-white dark:bg-gray-800/10 backdrop-blur-sm px-6 py-4 rounded-lg">
                    <p className="text-3xl font-bold">95%+</p>
                    <p className="text-sm opacity-90">Diagnostic Accuracy</p>
                  </div>
                  <div className="bg-white dark:bg-gray-800/10 backdrop-blur-sm px-6 py-4 rounded-lg">
                    <p className="text-3xl font-bold">50K+</p>
                    <p className="text-sm opacity-90">X-rays Analyzed</p>
                  </div>
                  <div className="bg-white dark:bg-gray-800/10 backdrop-blur-sm px-6 py-4 rounded-lg">
                    <p className="text-3xl font-bold">1000+</p>
                    <p className="text-sm opacity-90">Partner Dentists</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="py-16 bg-gray-50 dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                Built by Experts
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
                Our team combines AI researchers, experienced dentists, and healthcare
                technologists dedicated to improving dental care worldwide.
              </p>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};

export default About;

