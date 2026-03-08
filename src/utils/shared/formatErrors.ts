export function formatErrors(report: any): string {
  const errorMessages: string[] = [];

  if (report?.suites) {
    for (const suite of report.suites) {
      for (const spec of suite.specs) {
        if (!spec.ok) {
          const testResult = spec.tests[0]?.results[0];

          if (testResult?.error) {
            const cleanError = (testResult.error.message || testResult.error.value || '').replace(
              // remove terminal color codes
              /[][[\]()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g,
              ''
            );

            errorMessages.push(`Test: "${spec.title}" failed with error:\n${cleanError}`);
          }
        }
      }
    }
  }

  if (report?.errors) {
    for (const error of report.errors) {
      errorMessages.push(`Top-level error: ${error.message}\n${error.value || ''}`);
    }
  }

  if (errorMessages.length === 0) {
    return 'No specific errors found in the report, but the test run failed.';
  }

  return errorMessages.join('\n\n');
}
