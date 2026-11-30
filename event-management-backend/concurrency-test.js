const url = 'http://localhost:5000/api/registrations/6b0d585f3a89b01ded01f0a2';

const token = process.env.TEST_TOKEN;

if (!token) {
  throw new Error('TEST_TOKEN environment variable is missing');
}

async function register(name, email) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      attendeeName: name,
      attendeeEmail: email,
    }),
  });

  const data = await response.json();

  return {
    attendee: name,
    statusCode: response.status,
    response: data,
  };
}

async function runTest() {
  const results = await Promise.all([
    register('Concurrency User A', 'concurrency-a@example.com'),
    register('Concurrency User B', 'concurrency-b@example.com'),
  ]);

  console.log(JSON.stringify(results, null, 2));
}

runTest().catch(console.error);