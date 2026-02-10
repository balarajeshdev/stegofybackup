import React, { useEffect, useState } from 'react';
import { QrCode, TrendingUp, Users, Repeat, BarChart3, Eye } from 'lucide-react';
import { getAllQRCodes, getQRAnalytics, QRCode as QRCodeType, QRAnalytics } from '../api/qrCodes';
import QRAnalyticsDetailPage from './QRAnalyticsDetailPage';

interface QRWithAnalytics {
  qr: QRCodeType;
  analytics: QRAnalytics | null;
}

const QRAnalyticsOverview: React.FC = () => {
  const [qrCodes, setQrCodes] = useState<QRWithAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQRId, setSelectedQRId] = useState<string | null>(null);
  const [totalStats, setTotalStats] = useState({
    totalQRs: 0,
    totalScans: 0,
    totalUniqueScanners: 0,
    totalFirstTime: 0,
    totalRepeat: 0,
    avgScanFrequency: 0
  });

  useEffect(() => {
    loadQRAnalytics();
  }, []);

  const loadQRAnalytics = async () => {
    setLoading(true);
    try {
      const allQRCodes = await getAllQRCodes();

      const qrWithAnalytics = await Promise.all(
        allQRCodes.map(async (qr) => {
          const analytics = await getQRAnalytics(qr.id);
          return { qr, analytics };
        })
      );

      setQrCodes(qrWithAnalytics);

      const stats = qrWithAnalytics.reduce(
        (acc, { analytics }) => {
          if (analytics) {
            acc.totalScans += analytics.total_scans;
            acc.totalUniqueScanners += analytics.unique_scanners;
            acc.totalFirstTime += analytics.first_time_scans;
            acc.totalRepeat += analytics.repeat_scans;
          }
          return acc;
        },
        { totalScans: 0, totalUniqueScanners: 0, totalFirstTime: 0, totalRepeat: 0 }
      );

      const avgFreq = stats.totalUniqueScanners > 0
        ? stats.totalScans / stats.totalUniqueScanners
        : 0;

      setTotalStats({
        totalQRs: allQRCodes.length,
        ...stats,
        avgScanFrequency: Number(avgFreq.toFixed(2))
      });
    } catch (error) {
      console.error('Error loading QR analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFrequencyBadgeColor = (bucket: string) => {
    const colorMap = {
      'one-time': 'bg-gray-100 text-gray-800',
      'low-repeat': 'bg-yellow-100 text-yellow-800',
      'medium-repeat': 'bg-orange-100 text-orange-800',
      'high-repeat': 'bg-green-100 text-green-800'
    };
    return colorMap[bucket as keyof typeof colorMap] || 'bg-gray-100 text-gray-800';
  };

  const getFrequencyLabel = (bucket: string) => {
    const labelMap = {
      'one-time': 'One-time',
      'low-repeat': 'Low Repeat',
      'medium-repeat': 'Medium Repeat',
      'high-repeat': 'High Repeat'
    };
    return labelMap[bucket as keyof typeof labelMap] || 'Unknown';
  };

  if (selectedQRId) {
    return (
      <QRAnalyticsDetailPage
        qrCodeId={selectedQRId}
        onBack={() => setSelectedQRId(null)}
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">QR Code Analytics</h2>
        <p className="text-gray-600">Track scan metrics and engagement for all your QR codes</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium opacity-90">Total QR Codes</span>
            <QrCode className="w-5 h-5 opacity-90" />
          </div>
          <div className="text-3xl font-bold">{totalStats.totalQRs}</div>
          <p className="text-xs opacity-75 mt-1">Active QR codes</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium opacity-90">Total Scans</span>
            <BarChart3 className="w-5 h-5 opacity-90" />
          </div>
          <div className="text-3xl font-bold">{totalStats.totalScans.toLocaleString()}</div>
          <p className="text-xs opacity-75 mt-1">Across all QR codes</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium opacity-90">Unique Scanners</span>
            <Users className="w-5 h-5 opacity-90" />
          </div>
          <div className="text-3xl font-bold">{totalStats.totalUniqueScanners.toLocaleString()}</div>
          <p className="text-xs opacity-75 mt-1">Individual users</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">First-time Scans</span>
            <TrendingUp className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{totalStats.totalFirstTime.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">New user interactions</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Repeat Scans</span>
            <Repeat className="w-5 h-5 text-orange-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{totalStats.totalRepeat.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">Returning user scans</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Avg Scan Frequency</span>
            <BarChart3 className="w-5 h-5 text-green-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{totalStats.avgScanFrequency}</div>
          <p className="text-xs text-gray-500 mt-1">Scans per user</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Individual QR Code Performance</h3>
          <p className="text-sm text-gray-600 mt-1">Click on any QR code to view detailed analytics</p>
        </div>

        {qrCodes.length === 0 ? (
          <div className="p-12 text-center">
            <QrCode className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No QR codes found</p>
            <p className="text-sm text-gray-500 mt-1">Create your first QR code to start tracking analytics</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    QR Code
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Scans
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Unique Users
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    First-time
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Repeat
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Frequency
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Engagement
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {qrCodes.map(({ qr, analytics }) => (
                  <tr key={qr.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <QrCode className="w-5 h-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{qr.name}</div>
                          {qr.campaign_name && (
                            <div className="text-xs text-gray-500">{qr.campaign_name}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-sm font-semibold text-gray-900">
                        {analytics?.total_scans.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-sm text-gray-900">
                        {analytics?.unique_scanners.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-sm text-purple-600">
                        {analytics?.first_time_scans.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-sm text-orange-600">
                        {analytics?.repeat_scans.toLocaleString() || '0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-sm font-semibold text-gray-900">
                        {analytics?.scan_frequency.toFixed(1) || '0.0'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {analytics && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getFrequencyBadgeColor(analytics.frequency_bucket)}`}>
                          {getFrequencyLabel(analytics.frequency_bucket)}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedQRId(qr.id)}
                        className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h4 className="font-semibold text-blue-900 mb-3">Understanding Scan Frequency Buckets</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="flex items-start space-x-3">
            <div className="w-3 h-3 bg-gray-500 rounded-full mt-1"></div>
            <div>
              <span className="font-medium text-blue-900">One-time (~1.0):</span>
              <span className="text-blue-800"> One-time curiosity - Users scanned once and didn't return</span>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-3 h-3 bg-yellow-500 rounded-full mt-1"></div>
            <div>
              <span className="font-medium text-blue-900">Low repeat (1.5 – 2.0):</span>
              <span className="text-blue-800"> Occasional utility - Some users returning</span>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-3 h-3 bg-orange-500 rounded-full mt-1"></div>
            <div>
              <span className="font-medium text-blue-900">Medium repeat (2.5 – 3.5):</span>
              <span className="text-blue-800"> Repeat engagement - Regular user interest</span>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="w-3 h-3 bg-green-500 rounded-full mt-1"></div>
            <div>
              <span className="font-medium text-blue-900">High repeat (4.0+):</span>
              <span className="text-blue-800"> Strong habit - Highly engaged users</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRAnalyticsOverview;
