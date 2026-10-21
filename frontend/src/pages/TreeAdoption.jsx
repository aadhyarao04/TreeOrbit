import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Heart, Loader, MapPin, TreePine } from 'lucide-react';
import api from '../utils/api';

const TreeAdoption = () => {
  const [availableTrees, setAvailableTrees] = useState([]);
  const [availablePagination, setAvailablePagination] = useState({ page: 1, pages: 1 });
  const [adoptions, setAdoptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyTreeId, setBusyTreeId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAdoptions = useCallback(async (page = 1) => {
    const [available, mine] = await Promise.all([
      api.get('/adoptions/available', { params: { page, limit: 12 } }),
      api.get('/adoptions/mine'),
    ]);
    setAvailableTrees(available.data.trees);
    setAvailablePagination(available.data.pagination);
    setAdoptions(mine.data);
  }, []);

  useEffect(() => {
    loadAdoptions(1)
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Could not load adoption information.');
      })
      .finally(() => setLoading(false));
  }, [loadAdoptions]);

  const adoptTree = async (tree) => {
    setBusyTreeId(tree._id);
    setError('');
    setSuccess('');
    try {
      await api.post(`/adoptions/${encodeURIComponent(tree.qrCodeId)}`);
      await loadAdoptions(availablePagination.page);
      setSuccess(`${tree.species} is now in your stewardship list.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not adopt this tree. Please try again.');
    } finally {
      setBusyTreeId('');
    }
  };

  const endAdoption = async (adoption) => {
    setError('');
    setSuccess('');
    try {
      await api.delete(`/adoptions/${adoption._id}`);
      await loadAdoptions(availablePagination.page);
      setSuccess('Adoption ended.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not end this adoption.');
    }
  };

  const changeAvailablePage = async (page) => {
    setError('');
    try {
      await loadAdoptions(page);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load available trees.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-green-800" aria-label="Loading adoptions" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        <header className="text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-800">
            <Heart size={32} aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">Tree Stewardship</h1>
          <p className="mx-auto mt-3 max-w-2xl text-gray-600">
            Take responsibility for a registered tree and help the community keep its condition up to date.
          </p>
        </header>

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
            <AlertCircle size={18} /> {error}
          </p>
        )}
        {success && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">{success}</p>}

        <section>
          <h2 className="mb-5 flex items-center text-2xl font-bold text-gray-900">
            <MapPin className="mr-2 text-green-700" size={24} /> Available trees
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {availableTrees.length === 0 ? (
              <p className="col-span-full rounded-2xl border border-gray-100 bg-white p-8 text-center text-gray-600">
                No trees are currently available for stewardship.
              </p>
            ) : availableTrees.map((tree) => (
              <article key={tree._id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="flex h-36 items-center justify-center bg-green-50">
                  {tree.photoUrl
                    ? <img src={tree.photoUrl} alt={tree.species} className="h-full w-full object-cover" />
                    : <TreePine size={44} className="text-green-800" aria-hidden="true" />}
                </div>
                <div className="p-5">
                  <h3 className="text-xl font-bold text-gray-900">{tree.species}</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    ID {tree.qrCodeId} Â· {tree.locationType} Â· {tree.status}
                  </p>
                  <button
                    type="button"
                    onClick={() => adoptTree(tree)}
                    disabled={busyTreeId === tree._id}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-green-800 px-4 py-2.5 font-bold text-green-800 hover:bg-green-800 hover:text-white disabled:opacity-60"
                  >
                    {busyTreeId === tree._id
                      ? <><Loader className="h-4 w-4 animate-spin" /> Savingâ€¦</>
                      : <><Heart size={18} /> Become steward</>}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {availablePagination.pages > 1 && (
            <div className="mt-5 flex items-center justify-between">
              <button
                type="button"
                disabled={availablePagination.page <= 1}
                onClick={() => changeAvailablePage(availablePagination.page - 1)}
                className="rounded-lg border px-4 py-2 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {availablePagination.page} of {availablePagination.pages}
              </span>
              <button
                type="button"
                disabled={availablePagination.page >= availablePagination.pages}
                onClick={() => changeAvailablePage(availablePagination.page + 1)}
                className="rounded-lg border px-4 py-2 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </section>

        <section className="border-t border-gray-200 pt-8">
          <h2 className="mb-5 flex items-center text-2xl font-bold text-gray-900">
            <TreePine className="mr-2 text-green-800" size={24} /> Your adopted trees
          </h2>
          <div className="rounded-3xl border border-gray-100 bg-white p-3 sm:p-5">
            {adoptions.length === 0 ? (
              <p className="p-6 text-center text-gray-600">You have not adopted a tree yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {adoptions.map((adoption) => (
                  <li key={adoption._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                    <TreePine size={30} className="text-green-800" aria-hidden="true" />
                    <div className="flex-1">
                      <p className="font-bold text-gray-900">
                        {adoption.tree?.species} Â· ID {adoption.tree?.qrCodeId}
                      </p>
                      <p className="text-sm text-gray-600">
                        Adopted {new Date(adoption.adoptedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/report?id=${adoption.tree?.qrCodeId}`} className="rounded-xl border border-green-800 px-3 py-2 text-sm font-semibold text-green-800">
                        Report condition
                      </Link>
                      <button type="button" onClick={() => endAdoption(adoption)} className="rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700">
                        End adoption
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default TreeAdoption;
