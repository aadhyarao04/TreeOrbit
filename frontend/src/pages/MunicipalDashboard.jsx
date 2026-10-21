import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend } from 'recharts';
import { Activity, AlertTriangle, CheckCircle, Droplets, MapPin, TreePine, TrendingUp } from 'lucide-react';
import api from '../utils/api';

const MunicipalDashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    healthy: 0,
    needsWater: 0,
    damaged: 0,
    dead: 0,
    recentIssues: [],
    monthlyPlantings: [],
  });
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewingId, setReviewingId] = useState('');

  const loadDashboard = async () => {
    const [statsResponse, issuesResponse, reportsResponse] = await Promise.all([
      api.get('/trees/stats'),
      api.get('/trees?needsAttention=true&limit=5'),
      api.get('/trees/reports'),
    ]);
    setStats({
      ...statsResponse.data,
      recentIssues: issuesResponse.data.trees,
    });
    setReports(reportsResponse.data);
  };

  useEffect(() => {
    loadDashboard()
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Could not load the municipal dashboard.');
      })
      .finally(() => setLoading(false));
  }, []);

  const reviewReport = async (reportId, decision) => {
    setReviewingId(reportId);
    setError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/trees/reports/${reportId}/review`, { decision });
      await loadDashboard();
      if (data.notificationWarning) setNotice(data.notificationWarning);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not review this report.');
    } finally {
      setReviewingId('');
    }
  };

  const pieData = [
    { name: 'Healthy', value: stats.healthy, color: '#2E7D32' }, // Primary Green
    { name: 'Needs Water', value: stats.needsWater, color: '#eab308' }, // Yellow
    { name: 'Damaged', value: stats.damaged, color: '#f97316' }, // Orange
    { name: 'Dead', value: stats.dead, color: '#ef4444' }, // Red
  ];

  const barData = stats.monthlyPlantings;

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-full border-4 border-[#2E7D32] border-t-transparent animate-spin"></div></div>;

  return (
    <div className="bg-gray-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">

        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Municipal Dashboard</h2>
            <p className="text-gray-500 mt-1">Current overview of tracked trees, reported conditions, and review work.</p>
          </div>
        </div>
        {error && <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-yellow-900">{notice}</p>}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { icon: TreePine, label: 'Trees Tracked', value: stats.total, color: 'text-[#2E7D32]', bg: 'bg-[#f0fdf4]', border: 'border-[#bbf7d0]' },
            { icon: CheckCircle, label: 'Healthy Trees', value: stats.healthy, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-100' },
            { icon: Droplets, label: 'Needs Maintenance', value: stats.needsWater + stats.damaged, color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-100' },
            { icon: AlertTriangle, label: 'Critical / Dead', value: stats.dead, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-100' },
          ].map((kpi, idx) => (
            <div
              key={idx}
              className={`bg-white p-6 rounded-2xl border ${kpi.border} shadow-sm relative overflow-hidden group`}
            >
              <div className={`absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform ${kpi.color}`}>
                <kpi.icon size={80} />
              </div>
              <div className="relative z-10">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${kpi.bg} ${kpi.color}`}>
                  <kpi.icon className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-1">{kpi.label}</p>
                <h3 className="text-4xl font-extrabold text-gray-900">{kpi.value}</h3>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">

           {/* Chart: Health Distribution */}
           <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col">
              <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center">
                <Activity className="w-5 h-5 mr-2 text-[#2E7D32]" /> Health Distribution
              </h3>
              <p className="text-sm text-gray-500 mb-6">Current status of all registered trees.</p>

              <div className="flex-1 min-h-[250px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      innerRadius={70}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                      itemStyle={{ fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text for Donut Chart */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-extrabold text-gray-900">{Math.round((stats.healthy / stats.total) * 100) || 0}%</span>
                  <span className="text-xs text-gray-500 font-bold uppercase">Healthy</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-6 text-sm">
                 {pieData.map((d, i) => (
                    <div key={i} className="flex items-center p-2 rounded-lg bg-gray-50">
                       <div className="w-3 h-3 rounded-full mr-2 shadow-sm" style={{ backgroundColor: d.color }}></div>
                       <span className="font-medium text-gray-700">{d.name} <span className="text-xs text-gray-400 ml-1">({d.value})</span></span>
                    </div>
                 ))}
              </div>
           </div>

           {/* Chart: Planting Trends */}
           <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col">
              <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-[#2E7D32]" /> Planting Trends
              </h3>
              <p className="text-sm text-gray-500 mb-6">Trees planted in each of the last six months.</p>

              <div className="flex-1 min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} />
                    <Tooltip
                      cursor={{fill: '#f3f4f6'}}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    />
                    <Bar dataKey="planted" fill="#81C784" radius={[6, 6, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
           </div>

        </div>

        <section className="mb-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Reports awaiting review</h3>
              <p className="mt-1 text-sm text-gray-600">Verify or reject citizen-submitted tree observations.</p>
            </div>
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-900">{reports.length} pending</span>
          </div>
          {reports.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-5 text-center text-gray-600">No reports are waiting for review.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {reports.map((report) => (
                <li key={report._id} className="flex flex-col gap-4 py-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900">
                      {report.tree?.species} Â· {report.status} Â· ID {report.tree?.qrCodeId}
                    </p>
                    <p className="text-sm text-gray-600">
                      Submitted by {report.submittedBy?.name || 'User'} on {new Date(report.createdAt).toLocaleDateString()}
                    </p>
                    {report.comment && <p className="mt-1 text-sm text-gray-700">{report.comment}</p>}
                    {report.photoUrl && <a href={report.photoUrl} target="_blank" rel="noreferrer" className="text-sm text-green-800 underline">View report photo</a>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={reviewingId === report._id} onClick={() => reviewReport(report._id, 'verified')} className="rounded-lg bg-green-800 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">Verify</button>
                    <button type="button" disabled={reviewingId === report._id} onClick={() => reviewReport(report._id, 'rejected')} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-800 disabled:opacity-60">Reject</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Action Priority List */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm">
           <div className="flex justify-between items-center mb-6">
             <div>
               <h3 className="text-xl font-bold text-gray-900 flex items-center">
                 <AlertTriangle className="w-6 h-6 mr-2 text-orange-500" /> Trees Needing Attention
               </h3>
               <p className="text-sm text-gray-500 mt-1">Trees with a current condition that may need follow-up.</p>
             </div>
             <Link to="/map" className="text-sm font-bold text-[#2E7D32] hover:text-[#1B5E20] bg-[#f0fdf4] px-4 py-2 rounded-xl border border-[#bbf7d0] transition-colors">
               Browse map
             </Link>
           </div>

           <div className="overflow-x-auto">
             <table className="w-full text-left border-collapse">
               <thead>
                 <tr className="border-b border-gray-100 text-sm font-bold text-gray-500 uppercase tracking-wider">
                   <th className="pb-4 pl-4">Tree ID</th>
                   <th className="pb-4">Species</th>
                   <th className="pb-4">Status</th>
                   <th className="pb-4">Location</th>
                   <th className="pb-4 text-right pr-4">Action</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-50">
                 {stats.recentIssues.length === 0 ? (
                   <tr>
                     <td colSpan="5" className="py-8 text-center text-gray-500 font-medium bg-gray-50 rounded-xl mt-4">
                       No trees are currently flagged for attention.
                     </td>
                   </tr>
                 ) : (
                   stats.recentIssues.map((issue) => (
                     <tr key={issue._id} className="hover:bg-gray-50 transition-colors group">
                       <td className="py-4 pl-4 font-mono text-sm text-gray-600">{issue.qrCodeId}</td>
                       <td className="py-4 font-bold text-gray-900">{issue.species}</td>
                       <td className="py-4">
                         <span className={`inline-flex flex-grow-0 items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${
                           issue.status === 'Needs Water' ? 'bg-yellow-100 text-yellow-800' :
                           issue.status === 'Damaged' ? 'bg-orange-100 text-orange-800' :
                           'bg-red-100 text-red-800'
                         }`}>
                           {issue.status}
                         </span>
                       </td>
                       <td className="py-4 text-sm text-gray-600 flex items-center">
                         <MapPin size={14} className="mr-1 text-gray-400" />
                         {Number.isFinite(issue.locationCoords?.latitude) && Number.isFinite(issue.locationCoords?.longitude)
                           ? `${issue.locationCoords.latitude.toFixed(3)}, ${issue.locationCoords.longitude.toFixed(3)}`
                           : 'Location unavailable'}
                       </td>
                       <td className="py-4 text-right pr-4">
                         <Link to={`/tree/${issue.qrCodeId}`} className="text-sm font-bold text-[#2E7D32] underline">
                           View tree
                         </Link>
                       </td>
                     </tr>
                   ))
                 )}
               </tbody>
             </table>
           </div>
        </div>

      </div>
    </div>
  );
};

export default MunicipalDashboard;
