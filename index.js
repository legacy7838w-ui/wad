import express from 'express';

const app = express();

app.all('*', async (req, res) => {
  const target = req.headers['x-relay-target'];
  const relayPath = req.headers['x-relay-path'] || '/';

  if (!target) {
    return res.status(400).json({ error: "Missing x-relay-target header" });
  }

  const targetUrl = target.replace(/\/$/, "") + relayPath;

  // Remove headers that might confuse the target server
  const headers = new Headers(req.headers);
  headers.delete('x-relay-target');
  headers.delete('x-relay-path');
  headers.delete('host');

  try {
    const response = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method !== 'GET' && req.method !== 'HEAD' ? JSON.stringify(req.body) : undefined,
    });

    // Forward the response back to the client
    const responseBody = await response.text();
    res.status(response.status).set(response.headers).send(responseBody);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch target URL' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Relay proxy listening on port ${port}`);
});
