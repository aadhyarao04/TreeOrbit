import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertCircle, TreePine } from 'lucide-react';
import api from '../utils/api';

const VolunteerDashboard = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadReports = async () => {
      try {
        const { data } = await api.get('/trees/reports/mine');
        if (active) setReports(data);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load your submitted reports.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-[70vh] bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Volunteer dashboard</h1>
            <p className="mt-2 text-gray-600">Review your submitted tree observations and registration options.</p>
          </div>
          <Link to="/register-tree" className="rounded-xl bg-green-800 px-4 py-3 font-semibold text-white">
            Register a tree
          </Link>
        </header>

        {error && <p role="alert" className="mb-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-red-800"><AlertCircle size={18} />{error}</p>}

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-gray-900">
            <Activity className="text-green-800" /> Submitted reports
          </h2>
          {loading ? (
            <p className="py-8 text-center text-gray-600">Loading reportsâ€¦</p>
          ) : reports.length === 0 ? (
            <div className="py-10 text-center text-gray-600">
              <TreePine className="mx-auto mb-3 text-green-800" size={32} />
              <p>You have not submitted a report yet.</p>
              <Link to="/map" className="mt-3 inline-block font-semibold text-green-800 underline">Browse trees</Link>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {reports.map((report) => (
                <li key={report._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {report.tree?.species || 'Tree'} Â· {report.status}
                    </p>
                    <p className="text-sm text-gray-600">
                      ID {report.tree?.qrCodeId || 'unavailable'} Â· Submitted {new Date(report.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
                    report.reviewStatus === 'verified'
                      ? 'bg-green-100 text-green-900'
                      : report.reviewStatus === 'rejected'
                        ? 'bg-red-100 text-red-900'
                        : 'bg-yellow-100 text-yellow-900'
                  }`}>
                    {report.reviewStatus}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default VolunteerDashboard;
