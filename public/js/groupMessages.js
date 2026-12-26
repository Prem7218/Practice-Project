
async function request(url, options) {
  const response = await fetch(url, { credentials: "include", ...options });
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(data.message || "Group request failed");
  return data;
}

export async function sendGroupMessage(id, message) {
  
  const result = await request('/groups/' + id + '/messages', {
    method: 'POST', 
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });

  return result.message;
}

export function mergeMessages(group, rows) {
  const index = new Map(group.messages.map(m => [Number(m.messageId), m]));
  const previous = index.size;
  for (const row of rows) {
    const id = Number(row.messageId);
    if (Number(row.groupId) !== Number(group.id) || !Number.isSafeInteger(id) || index.has(id)) continue;
    index.set(id, { messageId: id, type: row.isMine ? "sent" : "received",
      sender: row.senderName, senderId: row.senderId, text: row.message, time: row.createdAt });
  }
  group.messages = [...index.values()].sort((a,b) => a.messageId - b.messageId);
  return index.size - previous;
}

export async function loadPage(group, older = false) {
  if (older && (!group.before || group.loading)) return;
  const revision = group.revision = (group.revision || 0) + 1;
  const url = '/groups/' + group.id + '/messages' + (older ? '?before=' + group.before : '');
  group.loading = true;
  group.error = '';
  try {
    const data = await request(url);
    if (revision !== group.revision) return;
    // Restart at the latest contiguous page after reconnect. Keep live arrivals.
    if (!older && data.messages.length) {
      const newest = Number(data.messages.at(-1).messageId);
      group.messages = group.messages.filter(m => m.messageId > newest);
    }
    mergeMessages(group, data.messages);
    group.before = data.nextBefore;
    group.loaded = true;
  } catch (error) {
    if (revision === group.revision) {
      group.error = error.message;
      group.retryOlder = older;
    }
  } finally {
    if (revision === group.revision) group.loading = false;
  }
}
