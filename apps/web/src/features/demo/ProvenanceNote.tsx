import type { ScenarioFile } from '@repo-ghoul/core';
/** Fine print: says this is demo mode, links to the real commit so the data can be checked. */
export function ProvenanceNote({ file }: { file: ScenarioFile }) {
  return (
    <footer className="fine-print">
      <p>Demo mode: these are saved scans of real commits.</p>
      <p className="fine-links">
        <span>Scanned commit</span>
        <a className="tap-link" href={file.commit.url}>
          <code>{file.commit.sha.slice(0, 7)}</code>
        </a>
        <span>on {file.commit.date.slice(0, 10)}.</span>
        <span>Source for the 95.9%:</span>
        <a className="tap-link" href="https://webaim.org/projects/million/">
          WebAIM Million 2026
        </a>
      </p>
      <p>
        &ldquo;{file.commit.message}&rdquo; Automated checks cover roughly a third of accessibility
        problems.
      </p>
    </footer>
  );
}
