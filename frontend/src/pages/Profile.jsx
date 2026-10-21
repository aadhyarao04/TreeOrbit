import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, Award, LogOut, TreePine, User } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const { data } = await api.get('/users/profile');
        if (active) setProfile(data);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load your profile.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="py-16 text-center text-gray-600">Loading profileâ€¦</p>;
  if (error) return <p role="alert" className="mx-auto my-10 max-w-2xl rounded-xl bg-red-50 p-4 text-red-800">{error}</p>;
  if (!profile) return null;

  const stats = [
    { label: 'Reports submitted', value: profile.stats?.reportsSubmitted || 0, icon: Activity },
    { label: 'Reports verified', value: profile.stats?.verifiedReports || 0, icon: Award },
    { label: 'Active adoptions', value: profile.stats?.activeAdoptions || 0, icon: TreePine },
  ];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="h-28 bg-green-800" />
          <div className="px-6 pb-8 sm:px-10">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-green-50 text-green-800 shadow">
                  <User size={44} aria-hidden="true" />
                </div>
                <div className="pb-2">
                  <h1 className="text-2xl font-bold text-gray-900">{profile.name || user?.name}</h1>
                  <p className="text-gray-600">{profile.email || user?.email}</p>
                  <p className="mt-1 text-sm capitalize text-green-800">{profile.role || user?.role}</p>
                </div>
              </div>
              <button type="button" onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }} className="flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 font-semibold text-gray-700">
                <LogOut size={17} /> Sign out
              </button>
            </div>
            <div className="mt-7 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-3">
              {stats.map(({ label, value, icon }) => (
                <div key={label} className="rounded-2xl bg-gray-50 p-5 text-center">
                  {React.createElement(icon, {
                    className: 'mx-auto mb-2 text-green-800',
                    size: 22,
                    'aria-hidden': true,
                  })}
                  <p className="text-sm text-gray-600">{label}</p>
                  <p className="mt-1 text-3xl font-extrabold text-gray-900">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-gray-900">
            <Activity className="text-green-800" /> Recent activity
          </h2>
          {profile.recentActivities?.length ? (
            <ul className="divide-y divide-gray-100">
              {profile.recentActivities.map((activity, index) => (
                <li key={`${activity.type}-${activity.date}-${index}`} className="flex flex-wrap justify-between gap-2 py-4">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {activity.type}: {activity.tree}
                    </p>
                    {activity.status && (
                      <p className="text-sm text-gray-600">
                        {activity.status} Â· {activity.reviewStatus}
                      </p>
                    )}
                  </div>
                  <time className="text-sm text-gray-500" dateTime={activity.date}>
                    {new Date(activity.date).toLocaleDateString()}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl bg-gray-50 p-6 text-center text-gray-600">
              <AlertCircle className="mx-auto mb-2" aria-hidden="true" />
              No report or adoption activity yet.
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/report" className="rounded-xl bg-green-800 px-4 py-2 font-semibold text-white">Report a tree</Link>
            <Link to="/adopt" className="rounded-xl border border-green-800 px-4 py-2 font-semibold text-green-800">Browse stewardship</Link>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Profile;
