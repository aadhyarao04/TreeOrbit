export const normalizeEmail = (value) => (
  typeof value === 'string' ? value.trim().toLowerCase() : ''
);

export const validateRegistration = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    return 'Name must be between 2 and 80 characters';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return 'A valid email address is required';
  }
  if (password.length < 8 || password.length > 128) {
    return 'Password must be between 8 and 128 characters';
  }
  for (const key of ['street', 'city', 'state', 'pincode']) {
    if (body[key] !== undefined
      && (typeof body[key] !== 'string' || body[key].trim().length > 120)) {
      return `${key} must be text no longer than 120 characters`;
    }
  }
  if (body.role && body.role !== 'citizen') {
    return 'Account roles are assigned by an administrator';
  }

  const hasLatitude = body.latitude !== undefined && body.latitude !== '';
  const hasLongitude = body.longitude !== undefined && body.longitude !== '';
  if (hasLatitude !== hasLongitude) {
    return 'Both latitude and longitude are required together';
  }
  if (hasLatitude) {
    const latitude = body.latitude === undefined || body.latitude === '' ? Number.NaN : Number(body.latitude);
    const longitude = body.longitude === undefined || body.longitude === '' ? Number.NaN : Number(body.longitude);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
      || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      return 'Coordinates are outside the valid range';
    }
  }

  return null;
};

export const validateCredentials = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return 'A valid email address is required';
  }
  if (password.length === 0 || password.length > 128) {
    return 'A valid password is required';
  }

  return null;
};

export const validateTreeInput = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  if (typeof body.species !== 'string' || body.species.trim().length < 2
    || body.species.trim().length > 100) {
    return 'Species must be between 2 and 100 characters';
  }

  const plantationDate = new Date(body.plantationDate);
  if (!body.plantationDate || Number.isNaN(plantationDate.getTime())
    || plantationDate > new Date()) {
    return 'A valid plantation date no later than today is required';
  }

  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return 'Coordinates are outside the valid range';
  }

  if (!['roadside', 'government land', 'forest', 'private'].includes(body.locationType)) {
    return 'A valid location type is required';
  }

  if (!body.photoUrl || !isValidPhotoUrl(body.photoUrl)) {
    return 'A valid tree photo is required';
  }

  return null;
};

export const validateConditionReport = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  if (!['Healthy', 'Needs Water', 'Damaged', 'Dead'].includes(body.status)) {
    return 'A valid tree condition is required';
  }
  if (!body.photoUrl || !isValidPhotoUrl(body.photoUrl)) {
    return 'A valid report photo is required';
  }
  if (body.comment !== undefined
    && (typeof body.comment !== 'string' || body.comment.length > 1000)) {
    return 'Report comment must be a string of at most 1000 characters';
  }
  if (body.photoUrl !== undefined && body.photoUrl !== '') {
    if (!isValidPhotoUrl(body.photoUrl)) {
      return 'A valid photo URL is required';
    }
  }

  return null;
};

export const validateTreeIdentifier = (value) => {
  if (typeof value !== 'string' || !/^(?:[a-f0-9]{10}|[a-f0-9]{24})$/i.test(value)) {
    return 'Tree identifier must be a valid QR code ID or MongoDB ID';
  }
  return null;
};

export const validateMaintenanceTask = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  if (typeof body.qrCodeId !== 'string' || !/^[a-f0-9]{10}$/i.test(body.qrCodeId)) {
    return 'A valid tree QR code ID is required';
  }
  if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 100) {
    return 'Task title must be between 3 and 100 characters';
  }
  if (typeof body.description !== 'string' || body.description.trim().length < 5 || body.description.length > 1000) {
    return 'Task description must be between 5 and 1000 characters';
  }
  if (!['watering', 'protection', 'soil-care', 'pest-control', 'inspection', 'other'].includes(body.taskType)) {
    return 'A valid maintenance task type is required';
  }
  if (!['low', 'normal', 'high', 'urgent'].includes(body.priority)) {
    return 'A valid task priority is required';
  }
  return null;
};

export const validateTaskCompletion = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object';
  }
  if (typeof body.completionDetails !== 'string'
    || body.completionDetails.trim().length < 5
    || body.completionDetails.length > 2000) {
    return 'Completion details must be between 5 and 2000 characters';
  }
  if (body.photoUrl !== undefined && body.photoUrl !== ''
    && !isValidPhotoUrl(body.photoUrl)) {
    return 'A valid completion photo URL is required';
  }
  return null;
};

const isValidPhotoUrl = (value) => {
  if (typeof value !== 'string') {
    return false;
  }
  if (/^\/uploads\/[A-Za-z0-9-]+\.(?:jpg|png|webp)$/.test(value)) {
    return true;
  }
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
