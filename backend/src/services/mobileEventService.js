const clients = new Set();

export function addMobileClient(res) {
  clients.add(res);

  res.on("close", () => {
    clients.delete(res);
  });
}

export function broadcastMobileInspection(result) {
  const payload = `data: ${JSON.stringify(result)}\n\n`;

  for (const client of clients) {
    try {
      client.write(payload);
    } catch (error) {
      clients.delete(client);
    }
  }
}