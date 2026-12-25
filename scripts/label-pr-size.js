const {
  changedLines,
  sizeLabelChange,
  sizeLabelFor,
} = require('./check-pr-rules');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');

async function github(method, path, body) {
  const response = await fetch(`${process.env.GITHUB_API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    },
    body: body && JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`${method} ${path} failed with ${response.status}`);
  }

  return response.json();
}

async function main() {
  const { pull_request: pr } = JSON.parse(
    readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'),
  );
  const labelsPath = `/repos/${process.env.GITHUB_REPOSITORY}/issues/${pr.number}/labels`;
  const numstat = execFileSync('git', ['diff', '--numstat', 'HEAD^1', 'HEAD'], {
    encoding: 'utf8',
  });
  const lines = changedLines(numstat);
  const expected = sizeLabelFor(lines);
  const current = await github('GET', `${labelsPath}?per_page=100`);
  const { add, remove } = sizeLabelChange(
    current.map(label => label.name),
    expected,
  );

  for (const label of remove) {
    await github('DELETE', `${labelsPath}/${encodeURIComponent(label)}`);
  }

  if (add.length > 0) {
    await github('POST', labelsPath, { labels: add });
  }

  console.log(`${lines} changed lines: ${expected}.`);
}

main().catch(error => {
  console.error(`::error::${error.message}`);
  process.exitCode = 1;
});
