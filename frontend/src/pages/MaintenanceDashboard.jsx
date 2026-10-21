import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, ClipboardList, Loader, TreePine } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../utils/api';

const emptyForm = {
  qrCodeId: '',
  title: '',
  description: '',
  taskType: 'watering',
  priority: 'normal',
};

const statusLabels = {
  pending: 'Pending assignment',
  assigned: 'Assigned',
  in_progress: 'In progress',
  completed: 'Awaiting officer review',
  verified: 'Verified',
  rejected: 'Changes requested',
};

const MaintenanceDashboard = () => {
  const { user } = useAuth();
  const isOfficer = user?.role === 'officer';
  const [tasks, setTasks] = useState([]);
  const [trees, setTrees] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [volunteerSearch, setVolunteerSearch] = useState('');
  const [treeSearch, setTreeSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState({ open: 0, awaitingReview: 0, verified: 0 });
  const [form, setForm] = useState(emptyForm);
  const [assignments, setAssignments] = useState({});
  const [completionDetails, setCompletionDetails] = useState({});
  const [reviewComments, setReviewComments] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadTasks = useCallback(async (page = pagination.page) => {
    const { data } = await api.get('/maintenance', { params: { page, limit: 25 } });
    setTasks(data.tasks);
    setPagination(data.pagination);
    setSummary(data.summary);
  }, [pagination.page]);

  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      setLoading(true);
      setError('');
      try {
        const requests = [api.get('/maintenance', { params: { page: pagination.page, limit: 25 } })];
        if (isOfficer) {
          requests.push(
            api.get('/maintenance/volunteers', {
              params: { page: 1, limit: 100, search: volunteerSearch },
            }),
            api.get('/trees', { params: { page: 1, limit: 100, search: treeSearch } })
          );
        }
        const [taskResponse, volunteerResponse, treeResponse] = await Promise.all(requests);
        if (!active) return;
        setTasks(taskResponse.data.tasks);
        setPagination(taskResponse.data.pagination);
        setSummary(taskResponse.data.summary);
        if (volunteerResponse) setVolunteers(volunteerResponse.data.volunteers);
        if (treeResponse) setTrees(treeResponse.data.trees);
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load maintenance tasks.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadPage();
    return () => {
      active = false;
    };
  }, [isOfficer, pagination.page, treeSearch, volunteerSearch]);

  const runTaskAction = async (taskId, action) => {
    setBusyTaskId(taskId);
    setError('');
    setNotice('');
    try {
      const result = await action();
      await loadTasks();
      if (result?.data?.notificationWarning) setNotice(result.data.notificationWarning);
      if (result?.data?.historyWarning) setNotice(result.data.historyWarning);
      return true;
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this maintenance task.');
      return false;
    } finally {
      setBusyTaskId('');
    }
  };

  const createTask = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/maintenance', form);
      setForm(emptyForm);
      setNotice('Maintenance task created.');
      await loadTasks(1);
      setPagination((current) => ({ ...current, page: 1 }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create the task.');
    }
  };

  const assignTask = (taskId) => runTaskAction(taskId, () => api.patch(`/maintenance/${taskId}/assign`, {
    assignedTo: assignments[taskId],
  }));

  const reviewTask = (task, decision) => runTaskAction(task._id, () => api.patch(
    `/maintenance/${task._id}/review`,
    { decision, reviewComment: reviewComments[task._id] || '' }
  ));

  const pageTasks = (page) => {
    setPagination((current) => ({ ...current, page }));
    setLoading(true);
    setError('');
  };

  const summaries = [
    ['Open', summary.open],
    ['Awaiting review', summary.awaitingReview],
    ['Verified', summary.verified],
  ];

  return (
    <main className="min-h-[70vh] bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-7">
        <header>
          <h1 className="text-3xl font-bold text-gray-900">Maintenance tasks</h1>
          <p className="mt-2 text-gray-600">
            {isOfficer
              ? 'Create care work, assign volunteers, and verify submitted completion details.'
              : 'View your assigned tree-care work and submit completed work for officer review.'}
          </p>
        </header>

        {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"><AlertCircle size={19} />{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-green-900">{notice}</p>}

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Task summary">
          {summaries.map(([label, count]) => (
            <div key={label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <p className="text-sm text-gray-600">{label}</p>
              <p className="mt-1 text-3xl font-bold text-gray-900">{count}</p>
            </div>
          ))}
        </section>

        {isOfficer && (
          <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-gray-900">
              <ClipboardList className="text-green-800" /> Create a maintenance task
            </h2>
            <form onSubmit={createTask} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="maintenance-tree" className="mb-1 block text-sm font-semibold text-gray-800">Registered tree</label>
                <input
                  aria-label="Search registered trees"
                  value={treeSearch}
                  onChange={(event) => setTreeSearch(event.target.value)}
                  placeholder="Search trees by species or QR ID"
                  className="mb-2 w-full rounded-xl border border-gray-300 p-3"
                />
                <select id="maintenance-tree" required value={form.qrCodeId} onChange={(event) => setForm({ ...form, qrCodeId: event.target.value })} className="w-full rounded-xl border border-gray-300 p-3">
                  <option value="">Choose a tree</option>
                  {trees.map((tree) => <option key={tree._id} value={tree.qrCodeId}>{tree.species} Â· {tree.qrCodeId}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="maintenance-type" className="mb-1 block text-sm font-semibold text-gray-800">Task type</label>
                <select id="maintenance-type" value={form.taskType} onChange={(event) => setForm({ ...form, taskType: event.target.value })} className="w-full rounded-xl border border-gray-300 p-3">
                  <option value="watering">Watering</option>
                  <option value="protection">Tree protection</option>
                  <option value="soil-care">Soil care</option>
                  <option value="pest-control">Pest control</option>
                  <option value="inspection">Inspection</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="maintenance-title" className="mb-1 block text-sm font-semibold text-gray-800">Task title</label>
                <input id="maintenance-title" required minLength={3} maxLength={100} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="w-full rounded-xl border border-gray-300 p-3" />
              </div>
              <div>
                <label htmlFor="maintenance-priority" className="mb-1 block text-sm font-semibold text-gray-800">Priority</label>
                <select id="maintenance-priority" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className="w-full rounded-xl border border-gray-300 p-3">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="maintenance-description" className="mb-1 block text-sm font-semibold text-gray-800">Work details</label>
                <textarea id="maintenance-description" required minLength={5} maxLength={1000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full rounded-xl border border-gray-300 p-3" />
              </div>
              <button type="submit" className="rounded-xl bg-green-800 px-5 py-3 font-semibold text-white sm:col-span-2 sm:justify-self-start">Create task</button>
            </form>
          </section>
        )}

        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-bold text-gray-900">
            <TreePine className="text-green-800" /> {isOfficer ? 'All maintenance tasks' : 'Tasks assigned to you'}
          </h2>
          {loading ? (
            <div className="flex justify-center py-12"><Loader className="animate-spin text-green-800" aria-label="Loading tasks" /></div>
          ) : tasks.length === 0 ? (
            <div className="rounded-2xl bg-gray-50 p-8 text-center text-gray-600">
              <CheckCircle className="mx-auto mb-2 text-green-800" />
              {isOfficer ? 'No maintenance tasks have been created yet.' : 'No maintenance tasks are assigned to you.'}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {tasks.map((task) => (
                <li key={task._id} className="space-y-4 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900">{task.title}</h3>
                        <span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold capitalize text-green-900">{statusLabels[task.status]}</span>
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold capitalize text-gray-700">{task.priority} priority</span>
                      </div>
                      <p className="mt-1 text-sm text-gray-700">{task.description}</p>
                      <p className="mt-1 text-sm text-gray-500">
                        {task.tree?.species || 'Tree unavailable'} Â· {task.tree?.qrCodeId || 'no ID'} Â· {task.taskType}
                        {task.assignedTo?.name ? ` Â· Assigned to ${task.assignedTo.name}` : ''}
                      </p>
                      {task.completionDetails && (
                        <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
                          <strong>Completion details:</strong> {task.completionDetails}
                        </p>
                      )}
                      {task.reviewComment && <p className="mt-2 text-sm text-red-800">Review note: {task.reviewComment}</p>}
                    </div>
                  </div>

                  {isOfficer && ['pending', 'assigned'].includes(task.status) && (
                    <div className="flex flex-wrap gap-2">
                      <label htmlFor={`assignee-${task._id}`} className="sr-only">Assign {task.title} to a volunteer</label>
                      <input
                        aria-label="Search eligible volunteers"
                        value={volunteerSearch}
                        onChange={(event) => setVolunteerSearch(event.target.value)}
                        placeholder="Search volunteers by name or email"
                        className="min-w-56 rounded-lg border border-gray-300 p-2"
                      />
                      <select id={`assignee-${task._id}`} value={assignments[task._id] || task.assignedTo?._id || ''} onChange={(event) => setAssignments({ ...assignments, [task._id]: event.target.value })} className="min-w-56 rounded-lg border border-gray-300 p-2">
                        <option value="">Choose an eligible volunteer</option>
                        {volunteers.map((volunteer) => <option key={volunteer._id} value={volunteer._id}>{volunteer.name} Â· {volunteer.email}</option>)}
                      </select>
                      <button type="button" disabled={!assignments[task._id] && !task.assignedTo?._id || busyTaskId === task._id} onClick={() => assignTask(task._id)} className="rounded-lg bg-green-800 px-4 py-2 font-semibold text-white disabled:opacity-50">
                        {busyTaskId === task._id ? 'Savingâ€¦' : task.assignedTo ? 'Reassign' : 'Assign'}
                      </button>
                    </div>
                  )}

                  {!isOfficer && task.status === 'assigned' && (
                    <button type="button" disabled={busyTaskId === task._id} onClick={() => runTaskAction(task._id, () => api.patch(`/maintenance/${task._id}/start`))} className="rounded-lg bg-green-800 px-4 py-2 font-semibold text-white disabled:opacity-50">
                      Start task
                    </button>
                  )}

                  {!isOfficer && task.status === 'rejected' && (
                    <button type="button" disabled={busyTaskId === task._id} onClick={() => runTaskAction(task._id, () => api.patch(`/maintenance/${task._id}/start`))} className="rounded-lg bg-green-800 px-4 py-2 font-semibold text-white disabled:opacity-50">
                      Resume and revise
                    </button>
                  )}

                  {!isOfficer && task.status === 'in_progress' && (
                    <div className="space-y-2">
                      <label htmlFor={`completion-${task._id}`} className="block text-sm font-semibold text-gray-800">Completion details</label>
                      <textarea id={`completion-${task._id}`} minLength={5} maxLength={2000} rows={3} value={completionDetails[task._id] || ''} onChange={(event) => setCompletionDetails({ ...completionDetails, [task._id]: event.target.value })} className="w-full rounded-lg border border-gray-300 p-3" />
                      <button type="button" disabled={(completionDetails[task._id] || '').trim().length < 5 || busyTaskId === task._id} onClick={() => runTaskAction(task._id, () => api.patch(`/maintenance/${task._id}/complete`, { completionDetails: completionDetails[task._id] }))} className="rounded-lg bg-green-800 px-4 py-2 font-semibold text-white disabled:opacity-50">
                        Submit completed work
                      </button>
                    </div>
                  )}

                  {isOfficer && task.status === 'completed' && (
                    <div className="space-y-2">
                      <label htmlFor={`review-${task._id}`} className="block text-sm font-semibold text-gray-800">Review note (required when rejecting)</label>
                      <textarea id={`review-${task._id}`} maxLength={1000} rows={2} value={reviewComments[task._id] || ''} onChange={(event) => setReviewComments({ ...reviewComments, [task._id]: event.target.value })} className="w-full rounded-lg border border-gray-300 p-3" />
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busyTaskId === task._id} onClick={() => reviewTask(task, 'verified')} className="rounded-lg bg-green-800 px-4 py-2 font-semibold text-white disabled:opacity-50">Verify work</button>
                        <button type="button" disabled={(reviewComments[task._id] || '').trim().length < 3 || busyTaskId === task._id} onClick={() => reviewTask(task, 'rejected')} className="rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-800 disabled:opacity-50">Request changes</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!loading && pagination.pages > 1 && (
            <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
              <button type="button" disabled={pagination.page <= 1} onClick={() => pageTasks(pagination.page - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-50">Previous</button>
              <span className="text-sm text-gray-600">Page {pagination.page} of {pagination.pages}</span>
              <button type="button" disabled={pagination.page >= pagination.pages} onClick={() => pageTasks(pagination.page + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-50">Next</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default MaintenanceDashboard;
