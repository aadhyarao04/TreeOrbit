import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TreeMap from '../components/TreeMap';
import api from '../utils/api';
import { TreePine, Search } from 'lucide-react';

const MapPage = () => {

  const [trees, setTrees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filter, setFilter] = useState('All Trees');
  const [searchTerm, setSearchTerm] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const fetchTrees = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/trees', {
          params: {
            page: pagination.page,
            limit: 100,
            status: filter,
            search: searchTerm,
          },
          signal: controller.signal,
        });
        if (active) {
          setTrees(data.trees);
          setPagination(data.pagination);
        }
      } catch (err) {
        if (active && err.code !== 'ERR_CANCELED') {
          setError(err.response?.data?.message || 'Could not load trees. Please try again.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchTrees();
    return () => {
      active = false;
      controller.abort();
    };
  }, [pagination.page, filter, searchTerm]);

  const filters = ['All Trees', 'Healthy', 'Needs Water', 'Damaged', 'Dead'];

  /* SEARCH + FILTER */

  const handleTreeClick = (tree) => {

    navigate(`/tree/${tree.qrCodeId}`);

  };

  const getStatusColor = (status) => {

    switch (status) {

      case 'Healthy':
        return 'text-green-600 bg-green-100';

      case 'Needs Water':
        return 'text-yellow-600 bg-yellow-100';

      case 'Damaged':
        return 'text-orange-600 bg-orange-100';

      case 'Dead':
        return 'text-red-600 bg-red-100';

      default:
        return 'text-gray-600 bg-gray-100';

    }

  };

  return (

    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)]">

      {/* SIDEBAR */}

      <div className="w-full md:w-80 bg-white border-r">

        <div className="p-5">

          <h2 className="text-xl font-bold flex items-center mb-4">
            <TreePine className="mr-2 text-green-700" />
            Nearby Trees
          </h2>

          {/* SEARCH */}

          <div className="relative mb-4">

            <Search size={16} className="absolute left-3 top-3 text-gray-400"/>

            <label htmlFor="tree-search" className="sr-only">Search trees by species or ID</label>
            <input
              id="tree-search"
              type="text"
              placeholder="Search species or ID"
              value={searchTerm}
              onChange={(e) => {
                setPagination((current) => ({ ...current, page: 1 }));
                setSearchTerm(e.target.value);
              }}
              className="pl-10 pr-4 py-2 border rounded-lg w-full"
            />

          </div>

          {/* FILTERS */}

          <div className="flex flex-wrap gap-2">

            {filters.map(f => (

              <button
                key={f}
                onClick={() => {
                  setPagination((current) => ({ ...current, page: 1 }));
                  setFilter(f);
                }}
                aria-pressed={filter === f}
                className={`px-3 py-1 rounded-full text-xs ${
                  filter === f
                    ? 'bg-green-700 text-white'
                    : 'bg-gray-100'
                }`}
              >

                {f}

              </button>

            ))}

          </div>

        </div>

        {/* TREE LIST */}

        <div className="p-3 space-y-3 overflow-y-auto h-[70vh]">

          {loading ? (

            <div className="text-center text-gray-500">

              Loading trees...

            </div>

          ) : error ? (
            <p role="alert" className="text-center text-red-700">{error}</p>
          ) : trees.length === 0 ? (

            <div className="text-center text-gray-500">

              No trees found

            </div>

          ) : (

            trees.map(tree => (

              <button
                key={tree._id}
                onClick={() => handleTreeClick(tree)}
                type="button"
                className="w-full text-left p-4 border rounded-xl hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-700"
              >

                <div className="flex justify-between">

                  <h3 className="font-bold">

                    {tree.species}

                  </h3>

                  <span className={`text-xs px-2 py-1 rounded ${getStatusColor(tree.status)}`}>

                    {tree.status}

                  </span>

                </div>

                <p className="text-xs text-gray-500 mt-1">

                  ID: {tree.qrCodeId}

                </p>

              </button>

            ))

          )}

          {!loading && !error && pagination.pages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}
                className="rounded border px-3 py-2 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-xs text-gray-600">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}
                className="rounded border px-3 py-2 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}

        </div>

      </div>

      {/* MAP */}

      <div className="flex-1">

        <TreeMap
          trees={trees}
          onTreeClick={handleTreeClick}
        />

      </div>

    </div>

  );

};

export default MapPage;
