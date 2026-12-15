const base = {
  paths: ['BDD/features/**/*.feature'],
  require: [
    'BDD/support/**/*.js',
    'BDD/step_definitions/**/*.js',
  ],
  format: [
    'progress-bar',
    'html:reports/cucumber-report.html',
  ],
};

module.exports = {
  default: base,

  // Feature profiles
  Onboarding: { ...base, tags: '@Onboarding' },
  OnboardingStageProgress: { ...base, tags: '@OnboardingStageProgress' },
  SurveyCampaigns: { ...base, tags: '@SurveyCampaigns' },
  SurveyReports: { ...base, tags: '@SurveyReports' },
  SurveyTemplates: { ...base, tags: '@SurveyTemplates' },

  // Data-source profiles
  Json: { ...base, tags: '@Json' },
  Csv: { ...base, tags: '@Csv' },
  Excel: { ...base, tags: '@Excel' },
  DataTable: { ...base, tags: '@DataTable' },
  DataDriven: { ...base, tags: '@DataDriven' },

  // Test-type profiles
  Positive: { ...base, tags: '@Positive' },
  Negative: { ...base, tags: '@Negative' },
  Parameterized: { ...base, tags: '@Parameterized' },
  Static: { ...base, tags: '@Static' },
  Smoke: { ...base, tags: '@Smoke' },

  // Browser profiles
  chrome: { ...base, worldParameters: { browser: 'chrome' } },
  edge: { ...base, worldParameters: { browser: 'edge' } },
  firefox: { ...base, worldParameters: { browser: 'firefox' } },
  chromium: { ...base, worldParameters: { browser: 'chromium' } },
};
