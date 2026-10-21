import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { ArrowLeft, Calendar, MapPin, Activity, Camera, Heart, AlertTriangle, ShieldCheck, TreePine, Loader } from 'lucide-react';

const TreeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tree, setTree] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTree = async () => {
      try {
        const { data } = await api.get(`/trees/${id}`);
        setTree(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load this tree. Please try again.');
        setTree(null);
      } finally {
        setLoading(false);
      }
    };

    fetchTree();
  }, [id]);

  const getStatusConfig = (status) => {
    switch (status) {
      case 'Healthy': return { color: 'text-green-600', bg: 'bg-green-100', icon: ShieldCheck };
      case 'Needs Water': return { color: 'text-yellow-600', bg: 'bg-yellow-100', icon: AlertTriangle };
      case 'Damaged': return { color: 'text-orange-600', bg: 'bg-orange-100', icon: AlertTriangle };
      case 'Dead': return { color: 'text-red-600', bg: 'bg-red-100', icon: AlertTriangle };
      default: return { color: 'text-gray-600', bg: 'bg-gray-100', icon: Activity };
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader className="w-8 h-8 animate-spin text-[#2E7D32]" /></div>;
  if (error || !tree) return <div className="min-h-screen flex items-center justify-center p-4"><div className="bg-red-50 text-red-600 p-4 rounded-xl">{error || 'Tree not found'}</div></div>;

  const StatusIcon = getStatusConfig(tree.status).icon;
  const statusConfig = getStatusConfig(tree.status);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">

        {/* Header Actions */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-[#2E7D32] transition-colors mb-6 font-medium"
        >
          <ArrowLeft size={20} className="mr-2" /> Back to Map
        </button>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">

          {/* Top Section: Photo & Quick Status */}
          <div className="relative h-64 md:h-80 w-full bg-gray-200">
             {tree.photoUrl ? (
               <img src={tree.photoUrl} alt={tree.species} className="w-full h-full object-cover" />
             ) : (
               <div className="w-full h-full flex items-center justify-center bg-[#81C784]/20">
                 <TreePine size={64} className="text-[#2E7D32]/50" />
               </div>
             )}
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

             <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{tree.species}</h1>
                  <div className="flex items-center text-gray-200 text-sm">
                    <span className="font-mono bg-black/40 px-2 py-1 rounded backdrop-blur-sm mr-3">ID: {tree.qrCodeId || tree._id.substring(0,8)}</span>
                    {Number.isFinite(tree.locationCoords?.latitude) && Number.isFinite(tree.locationCoords?.longitude) && (
                      <span className="flex items-center">
                        <MapPin size={14} className="mr-1" />
                        {tree.locationCoords.latitude.toFixed(4)}, {tree.locationCoords.longitude.toFixed(4)}
                      </span>
                    )}
                  </div>
                </div>

                <div className={`flex items-center px-4 py-2 rounded-full backdrop-blur-md ${statusConfig.bg} ${statusConfig.color} font-bold shadow-lg border border-white/20`}>
                   <StatusIcon size={18} className="mr-2" />
                   {tree.status}
                </div>
             </div>
          </div>

          {/* Body Section */}
          <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* Left: Details */}
            <div className="md:col-span-2 space-y-6">
               <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b pb-2">
                    <Activity size={20} className="mr-2 text-[#2E7D32]" /> Tree Information
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex items-start">
                       <Calendar size={20} className="text-gray-400 mr-3 mt-0.5 shrink-0" />
                       <div>
                         <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Planted On</p>
                         <p className="text-gray-900 font-medium">{tree.plantationDate ? new Date(tree.plantationDate).toLocaleDateString() : 'Unknown'}</p>
                       </div>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex items-start">
                       <Activity size={20} className="text-gray-400 mr-3 mt-0.5 shrink-0" />
                       <div>
                         <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">Last Updated</p>
                         <p className="text-gray-900 font-medium">
                           {tree.updatedAt ? (() => {
                             const days = Math.floor((Date.now() - new Date(tree.updatedAt)) / (1000 * 60 * 60 * 24));
                             return days === 0 ? 'Today' : `${days} days ago`;
                           })() : 'Never'}
                         </p>
                       </div>
                    </div>
                  </div>
               </div>

               {tree.reports && tree.reports.length > 0 && (
                 <div>
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center border-b pb-2">
                      <Camera size={20} className="mr-2 text-[#2E7D32]" /> Report History
                    </h3>
                    <div className="space-y-3">
                      {tree.reports.map((report, idx) => (
                        <div key={report._id || idx} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg transition-colors border border-transparent hover:border-gray-100">
                          <div>
                            <p className="font-medium text-gray-900">{report.status}</p>
                            <p className="text-xs text-gray-500">{new Date(report.date).toLocaleDateString()}</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-md font-semibold ${getStatusConfig(report.status).bg} ${getStatusConfig(report.status).color}`}>
                            Verified
                          </span>
                        </div>
                      ))}
                    </div>
                 </div>
               )}
            </div>

            {/* Right: Actions */}
            <div className="space-y-4">
               <h3 className="text-lg font-bold text-gray-900 mb-4 md:mb-0 hidden md:block opacity-0">Actions</h3>

               <div className="bg-[#f0fdf4] border border-[#bbf7d0] p-5 rounded-2xl">
                 <h4 className="font-bold text-[#166534] mb-2 flex items-center"><Heart size={18} className="mr-2" /> Help this tree</h4>
                 <p className="text-sm text-[#166534]/80 mb-4 leading-relaxed">Local citizens can adopt or report the condition of this tree to ensure it grows healthy.</p>

                 <div className="space-y-3">
                   <button
                     onClick={() => navigate(`/report?id=${tree.qrCodeId}`)}
                     className="w-full flex justify-center items-center py-3 px-4 bg-white border border-[#2E7D32] text-[#2E7D32] rounded-xl hover:bg-[#2E7D32] hover:text-white transition-all font-bold shadow-sm"
                   >
                     <Camera size={18} className="mr-2" /> Report Condition
                   </button>
                   <button
                     onClick={() => navigate('/adopt')}
                     className="w-full flex justify-center items-center py-3 px-4 bg-[#2E7D32] text-white rounded-xl hover:bg-[#1B5E20] transition-all font-bold shadow-md"
                   >
                     <Heart size={18} className="mr-2" /> Adopt Tree
                   </button>
                 </div>
               </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default TreeDetails;
