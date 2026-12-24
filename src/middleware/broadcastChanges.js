const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function changeAction(method) {
  if (method === 'POST') return 'created';
  if (method === 'DELETE') return 'deleted';
  return 'updated';
}

function resourceFromPath(path) {
  const segments = path
    .split('?')[0]
    .split('/')
    .filter(Boolean)
    .filter((segment) => !['api', 'v1', 'owner', 'manager', 'accountant', 'vendor', 'service', 'admin'].includes(segment));

  const endpoint = segments[0] || 'data';
  return endpoint.replace(/^(add|create|update|delete|get|start|send|accept|cancel|mark|clear)-/, '');
}

/**
 * Broadcasts one lightweight invalidation event after every successful,
 * authenticated mutation. Clients can then refetch the affected view.
 */
export function broadcastChanges(io) {
  return function broadcastSuccessfulMutation(req, res, next) {
    res.once('finish', () => {
      if (!MUTATING_METHODS.has(req.method)
          || res.statusCode < 200
          || res.statusCode >= 300
          || !req.user) {
        return;
      }

      const path = req.originalUrl?.split('?')[0] || req.path;
      const event = {
        action: changeAction(req.method),
        resource: resourceFromPath(path),
        method: req.method,
        changed_at: new Date().toISOString(),
      };

      // Keep global invalidations free of record, user, and tenant identifiers.
      // Every authenticated client can decide whether its displayed resource
      // should be refreshed without learning anything about another tenant.
      io.emit('data:changed', event);
    });

    next();
  };
}

