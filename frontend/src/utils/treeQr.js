const TREE_IDENTIFIER_PATTERN = /^(?:[a-f0-9]{10}|[a-f0-9]{24})$/i;

export const parseTreeQrValue = (value) => {
  if (typeof value !== 'string') return null;
  const rawValue = value.trim();
  if (!rawValue) return null;

  let identifier = rawValue;
  try {
    const url = new URL(rawValue);
    const treePath = url.pathname.match(/\/tree\/([^/]+)\/?$/);
    const queryIdentifier = url.searchParams.get('id');
    if (treePath) identifier = decodeURIComponent(treePath[1]);
    else if (queryIdentifier) identifier = queryIdentifier;
  } catch {
    // A plain QR value is also supported.
  }

  return TREE_IDENTIFIER_PATTERN.test(identifier) ? identifier : null;
};
