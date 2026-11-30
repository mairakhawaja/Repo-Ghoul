import type { ScenarioFile } from '@repo-ghoul/core';

/** Says this is demo mode and links to the real commit so the data can be checked. */
export function ProvenanceNote({ file }: { file: ScenarioFile }) {
  return (
    <p className="provenance">
      Demo mode: these are saved scans of real commits. Scanned commit{' '}
      <a className="tap-link" href={file.commit.url}>
        <code>{file.commit.sha.slice(0, 7)}</code>
      </a>{' '}
      on {file.commit.date.slice(0, 10)} (&ldquo;{file.commit.message}&rdquo;).
    </p>
  );
}
