import React, { useEffect, useState } from 'react';
import { ArrowLeft, TrendingUp, Users, Repeat, BarChart3, Calendar, Eye, QrCode } from 'lucide-react';
import { getQRAnalytics, getQRScanTimeline, loadQRCodeById, QRAnalytics, QRScanTimelineData, QRCode as QRCodeType, getQRScanMethodTimeline, QRScanMethodTimelineData } from '../api/qrCodes';

interface QRAnalyticsDetailPageProps {
  qrCodeId: string;
  onBack: () => void;
}

const QRAnalyticsDetailPage: React.FC<QRAnalyticsDetailPageProps> = ({ qrCodeId, onBack }) => {
  const [analytics, setAnalytics] = useState<QRAnalytics | null>(null);
  const [timeline, setTimeline] = useState<QRScanTimelineData[]>([]);
  const [methodTimeline, setMethodTimeline] = useState<QRScanMethodTimelineData[]>([]);
  const [qrCode, setQrCode] = useState<QRCodeType | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    loadAnalyticsData();
  }, [qrCodeId, timeRange]);

  const loadAnalyticsData = async () => {
    setLoading(true);
    try {
      const [analyticsData, timelineData, methodTimelineData, qrData] = await Promise.all([
        getQRAnalytics(qrCodeId),
        getQRScanTimeline(qrCodeId, timeRange),
        getQRScanMethodTimeline(qrCodeId, timeRange),
        loadQRCodeById(qrCodeId)
      ]);

      setAnalytics(analyticsData);
      setTimeline(timelineData);
      setMethodTimeline(methodTimelineData);
      setQrCode(qrData);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFrequencyBucketInfo = (bucket: string) => {
    const bucketMap = {
      'one-time': { label: 'One-time', description: 'One-time curiosity', color: 'bg-gray-500', range: '~1.0' },
      'low-repeat': { label: 'Low Repeat', description: 'Occasional utility', color: 'bg-yellow-500', range: '1.5 – 2.0' },
      'medium-repeat': { label: 'Medium Repeat', description: 'Repeat engagement', color: 'bg-orange-500', range: '2.5 – 3.5' },
      'high-repeat': { label: 'High Repeat', description: 'Strong post-purchase habit', color: 'bg-green-500', range: '4.0+' }
    };
    return bucketMap[bucket as keyof typeof bucketMap] || bucketMap['one-time'];
  };

  const calculatePercentage = (part: number, total: number) => {
    if (total === 0) return 0;
    return ((part / total) * 100).toFixed(1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analytics || !qrCode) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No analytics data available</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Go Back
        </button>
      </div>
    );
  }

  const bucketInfo = getFrequencyBucketInfo(analytics.frequency_bucket);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{qrCode.name}</h2>
            <p className="text-sm text-gray-600">{qrCode.campaign_name || 'No campaign'}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(Number(e.target.value) as 7 | 30 | 90)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Total Scans</span>
            <BarChart3 className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{analytics.total_scans.toLocaleString()}</div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Unique Scanners</span>
            <Users className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{analytics.unique_scanners.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">Session-based tracking</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">First-time Scans</span>
            <TrendingUp className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{analytics.first_time_scans.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">
            {calculatePercentage(analytics.first_time_scans, analytics.total_scans)}% of total
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Repeat Scans</span>
            <Repeat className="w-5 h-5 text-orange-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{analytics.repeat_scans.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">
            {calculatePercentage(analytics.repeat_scans, analytics.total_scans)}% of total
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan Frequency</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Average Scans per User</span>
              <span className="text-2xl font-bold text-gray-900">{analytics.scan_frequency}</span>
            </div>
            <div className={`${bucketInfo.color} text-white p-4 rounded-lg`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">{bucketInfo.label}</span>
                <span className="text-sm opacity-90">{bucketInfo.range}</span>
              </div>
              <p className="text-sm opacity-90">{bucketInfo.description}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">First-time vs Repeat Scans</h3>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">First-time</span>
                <span className="text-sm font-semibold text-gray-900">
                  {analytics.first_time_scans} ({calculatePercentage(analytics.first_time_scans, analytics.total_scans)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-purple-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${calculatePercentage(analytics.first_time_scans, analytics.total_scans)}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Repeat</span>
                <span className="text-sm font-semibold text-gray-900">
                  {analytics.repeat_scans} ({calculatePercentage(analytics.repeat_scans, analytics.total_scans)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-orange-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${calculatePercentage(analytics.repeat_scans, analytics.total_scans)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Scan Method Breakdown</h3>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <QrCode className="w-4 h-4 text-blue-600 mr-2" />
                  <span className="text-sm text-gray-600">QR Code Scans</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {analytics.qr_scans} ({calculatePercentage(analytics.qr_scans || 0, analytics.total_scans)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${calculatePercentage(analytics.qr_scans || 0, analytics.total_scans)}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <Eye className="w-4 h-4 text-green-600 mr-2" />
                  <span className="text-sm text-gray-600">Direct URL Opens</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {analytics.direct_url_scans} ({calculatePercentage(analytics.direct_url_scans || 0, analytics.total_scans)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${calculatePercentage(analytics.direct_url_scans || 0, analytics.total_scans)}%` }}
                ></div>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center">
                  <BarChart3 className="w-4 h-4 text-gray-600 mr-2" />
                  <span className="text-sm text-gray-600">Unknown Source</span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {analytics.unknown_scans} ({calculatePercentage(analytics.unknown_scans || 0, analytics.total_scans)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-gray-400 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${calculatePercentage(analytics.unknown_scans || 0, analytics.total_scans)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Scan Method Timeline</h3>
            <span className="text-sm text-gray-600">Last {timeRange} days</span>
          </div>

          {methodTimeline.length > 0 ? (
            <div className="space-y-1 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-4 gap-3 text-xs font-medium text-gray-600 pb-2 border-b sticky top-0 bg-white">
                <div>Date</div>
                <div className="text-center">QR</div>
                <div className="text-center">Direct</div>
                <div className="text-right">Total</div>
              </div>
              {methodTimeline.map((day) => (
                <div key={day.scan_date} className="grid grid-cols-4 gap-3 text-xs py-2 hover:bg-gray-50 rounded">
                  <div className="text-gray-900 font-medium">
                    {new Date(day.scan_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric'
                    })}
                  </div>
                  <div className="text-center text-blue-600 font-semibold">{day.qr_scans}</div>
                  <div className="text-center text-green-600 font-semibold">{day.direct_url_scans}</div>
                  <div className="text-right text-gray-900 font-semibold">{day.total_scans}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 text-sm">
              No scan data available
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            Scan Timeline
          </h3>
          <span className="text-sm text-gray-600">Last {timeRange} days</span>
        </div>

        {timeline.length > 0 ? (
          <div className="space-y-2">
            <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-600 pb-2 border-b">
              <div>Date</div>
              <div className="text-right">Total</div>
              <div className="text-right">First-time</div>
              <div className="text-right">Repeat</div>
              <div className="text-right">Unique</div>
            </div>
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {timeline.map((day) => (
                <div key={day.scan_date} className="grid grid-cols-5 gap-4 text-sm py-2 hover:bg-gray-50 rounded">
                  <div className="text-gray-900">
                    {new Date(day.scan_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                  <div className="text-right font-semibold text-gray-900">{day.total_scans}</div>
                  <div className="text-right text-purple-600">{day.first_time_scans}</div>
                  <div className="text-right text-orange-600">{day.repeat_scans}</div>
                  <div className="text-right text-green-600">{day.unique_scanners}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No scan data available for this time period
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h4 className="font-semibold text-blue-900 mb-2">Scan Frequency Buckets Explained</h4>
        <div className="space-y-2 text-sm text-blue-800">
          <div className="flex justify-between">
            <span className="font-medium">One-time (~1.0):</span>
            <span>One-time curiosity</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Low repeat (1.5 – 2.0):</span>
            <span>Occasional utility</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Medium repeat (2.5 – 3.5):</span>
            <span>Repeat engagement</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">High repeat (4.0+):</span>
            <span>Strong post-purchase habit</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRAnalyticsDetailPage;
