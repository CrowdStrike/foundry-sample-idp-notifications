import { test as baseTest } from '@playwright/test';
import { WorkflowsPage } from '@crowdstrike/foundry-playwright';
import { ActionTestPage } from './pages/ActionTestPage';

type FoundryFixtures = {
  workflowsPage: WorkflowsPage;
  actionTestPage: ActionTestPage;
};

export const test = baseTest.extend<FoundryFixtures>({
  workflowsPage: async ({ page }, use) => {
    await use(new WorkflowsPage(page));
  },
  actionTestPage: async ({ page }, use) => {
    const actionTestPage = new ActionTestPage(page);
    await use(actionTestPage);
    await actionTestPage.deleteDraft();
  },
});

export { expect } from '@playwright/test';
