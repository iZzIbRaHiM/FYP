/**
 * Mockup M12 - Heatmap Visualization Screen
 * Interactive heatmap overlay showing AI attention/concern levels
 */

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  EyeSlashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { generateMockHeatmapData } from '../../utils/mockData';

// Types
interface HeatmapData {
  id: string;
  image_url: string;
  heatmap_url: string;
  conditions: {
    id: string;
    name: string;
    color: string;
    intensity: number;
    regions: {
      x: number;
      y: number;
      width: number;
      height: number;
      confidence: number;
      details: string;
    }[];
  }[];
  diagnosis_date: string;
}

const HeatmapVisualization: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [opacity, setOpacity] = useState(50);
  const [zoom, setZoom] = useState(100);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<any>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Fetch heatmap data
  const { data: heatmapData, isLoading } = useQuery({
    queryKey: ['heatmap', id],
    queryFn: async () => {
      try {
        const response = await api.get(`/diagnoses/${id}/heatmap/`);
        return response;
      } catch (error) {
        // Always return mock data for full feature demonstration
        console.log('Using mock data for heatmap visualization');
        return generateMockHeatmapData(id || '1');
      }
    },
    // Return mock data immediately
    initialData: generateMockHeatmapData(id || '1'),
  });

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 50));
  };

  const handleToggleCondition = (conditionId: string) => {
    setSelectedConditions(prev =>
      prev.includes(conditionId)
        ? prev.filter(id => id !== conditionId)
        : [...prev, conditionId]
    );
  };

  const handleExportHeatmap = () => {
    toast.success('Heatmap exported successfully');
    // In production, this would trigger actual export
  };

  const handleRegionClick = (region: any, condition: any) => {
    setSelectedRegion({
      ...region,
      conditionName: condition.name,
      conditionColor: condition.color,
    });
  };

  const getIntensityColor = (intensity: number) => {
    if (intensity >= 80) return 'from-red-500 to-orange-500';
    if (intensity >= 60) return 'from-orange-500 to-yellow-500';
    if (intensity >= 40) return 'from-yellow-500 to-green-500';
    return 'from-green-500 to-blue-500';
  };

  const activeConditions = selectedConditions.length > 0
    ? heatmapData?.conditions.filter((c: any) => selectedConditions.includes(c.id))
    : heatmapData?.conditions;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            AI Heatmap Visualization
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Interactive heatmap showing AI attention and concern levels across the dental image
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
        >
          ← Back
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Heatmap Display */}
        <div className="lg:col-span-3 space-y-4">
          {/* Controls */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              {/* Heatmap Toggle */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                    showHeatmap
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  {showHeatmap ? <EyeIcon className="h-5 w-5" /> : <EyeSlashIcon className="h-5 w-5" />}
                  {showHeatmap ? 'Hide Heatmap' : 'Show Heatmap'}
                </button>
              </div>

              {/* Opacity Slider */}
              {showHeatmap && (
                <div className="flex items-center gap-3 flex-1 max-w-xs">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    Opacity:
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-12">
                    {opacity}%
                  </span>
                </div>
              )}

              {/* Zoom Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleZoomOut}
                  className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
                  title="Zoom Out"
                >
                  <MagnifyingGlassMinusIcon className="h-5 w-5" />
                </button>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 w-16 text-center">
                  {zoom}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="p-2 bg-gray-100 hover:bg-gray-200 rounded-lg"
                  title="Zoom In"
                >
                  <MagnifyingGlassPlusIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Export Button */}
              <button
                onClick={handleExportHeatmap}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <ArrowDownTrayIcon className="h-5 w-5" />
                Export
              </button>
            </div>
          </div>

          {/* Image Display */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="relative overflow-hidden rounded-lg bg-gray-100" style={{ minHeight: '500px' }}>
              {/* Original Image */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{
                  transform: `scale(${zoom / 100}) translate(${pan.x}px, ${pan.y}px)`,
                  transition: 'transform 0.2s',
                }}
              >
                <img
                  src={heatmapData?.image_url}
                  alt="Dental X-Ray"
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              {/* Heatmap Overlay */}
              {showHeatmap && (
                <div
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{
                    opacity: opacity / 100,
                    transform: `scale(${zoom / 100}) translate(${pan.x}px, ${pan.y}px)`,
                    transition: 'transform 0.2s, opacity 0.2s',
                  }}
                >
                  {/* Simulated heatmap - in production this would be actual heatmap image */}
                  <div className="relative w-full h-full">
                    {activeConditions?.map((condition: any) =>
                      condition.regions.map((region: any, idx: number) => (
                        <div
                          key={`${condition.id}-${idx}`}
                          onClick={() => handleRegionClick(region, condition)}
                          className="absolute cursor-pointer pointer-events-auto hover:ring-2 ring-white transition-all"
                          style={{
                            left: `${region.x}px`,
                            top: `${region.y}px`,
                            width: `${region.width}px`,
                            height: `${region.height}px`,
                            backgroundColor: condition.color,
                            opacity: 0.6,
                            borderRadius: '8px',
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Intensity Legend */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Heatmap Intensity Legend
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className={`h-4 flex-1 rounded-full bg-gradient-to-r ${getIntensityColor(90)}`}></div>
                <span className="text-sm text-gray-700 dark:text-gray-300 w-32">High Concern (80-100%)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className={`h-4 flex-1 rounded-full bg-gradient-to-r ${getIntensityColor(70)}`}></div>
                <span className="text-sm text-gray-700 dark:text-gray-300 w-32">Medium (60-79%)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className={`h-4 flex-1 rounded-full bg-gradient-to-r ${getIntensityColor(50)}`}></div>
                <span className="text-sm text-gray-700 dark:text-gray-300 w-32">Low (40-59%)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className={`h-4 flex-1 rounded-full bg-gradient-to-r ${getIntensityColor(30)}`}></div>
                <span className="text-sm text-gray-700 dark:text-gray-300 w-32">Minimal (0-39%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Condition Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Filter Conditions
            </h3>
            <div className="space-y-2">
              {heatmapData?.conditions.map((condition: any) => (
                <label key={condition.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedConditions.length === 0 || selectedConditions.includes(condition.id)}
                    onChange={() => handleToggleCondition(condition.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: condition.color }}
                    ></div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {condition.name}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {condition.intensity}%
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Region Details */}
          {selectedRegion && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Region Details
                </h3>
                <button
                  onClick={() => setSelectedRegion(null)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: selectedRegion.conditionColor }}
                    ></div>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {selectedRegion.conditionName}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Confidence
                  </label>
                  <div className="mt-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-lg font-bold text-gray-900 dark:text-white">
                        {selectedRegion.confidence}%
                      </span>
                      <span className={`text-xs font-medium ${
                        selectedRegion.confidence >= 80 ? 'text-green-600' :
                        selectedRegion.confidence >= 60 ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {selectedRegion.confidence >= 80 ? 'High' :
                         selectedRegion.confidence >= 60 ? 'Medium' : 'Low'}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          selectedRegion.confidence >= 80 ? 'bg-green-500' :
                          selectedRegion.confidence >= 60 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${selectedRegion.confidence}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    Details
                  </label>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                    {selectedRegion.details}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Statistics */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Statistics
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Total Conditions:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {heatmapData?.conditions.length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">High Intensity Areas:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {heatmapData?.conditions.filter((c: any) => c.intensity >= 80).length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Regions Detected:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {heatmapData?.conditions.reduce((acc: number, c: any) => acc + c.regions.length, 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeatmapVisualization;
