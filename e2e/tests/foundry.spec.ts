import { test, expect } from '../src/fixtures';

test.describe.configure({ mode: 'serial' });

test.describe('IdP Notifications - E2E Tests', () => {
  test('should verify exposed actions are available in workflow builder', async ({ workflowsPage }) => {
    // This app provides identity system notifications
    // We verify both exposed actions are available in the workflow builder
    // Increase timeout as we're testing 2 actions with search waits
    test.setTimeout(120000); // 2 minutes
    await workflowsPage.navigateToWorkflows();
    await workflowsPage.createNewWorkflow();

    // Select "On demand" trigger
    const onDemandTrigger = workflowsPage.page.getByText('On demand').first();
    await onDemandTrigger.click();

    const nextButton = workflowsPage.page.getByRole('button', { name: 'Next' });
    await nextButton.click();

    await workflowsPage.page.waitForLoadState('domcontentloaded');
    await workflowsPage.page.getByText('Add next').waitFor({ state: 'visible', timeout: 10000 });

    // Click "Add action" button once to open the action selection dialog
    const addNextMenu = workflowsPage.page.getByTestId('add-next-menu-container');
    const addActionButton = addNextMenu.getByTestId('context-menu-seq-action-button');
    await addActionButton.click();
    await workflowsPage.page.waitForLoadState('domcontentloaded');

    // Wait for search box to be visible
    const searchBox = workflowsPage.page.getByRole('searchbox').or(workflowsPage.page.getByPlaceholder(/search/i));
    await searchBox.waitFor({ state: 'visible', timeout: 10000 });

    // Wait for initial action list loading to complete
    const loadingMessages = workflowsPage.page.getByText('This may take a few moments');
    await loadingMessages.first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    await workflowsPage.page.waitForLoadState('domcontentloaded');

    // Verify all exposed actions by checking their Configure sections
    const expectedActions = [
      'Get latest identity system notifications',
      'Get domain controller sensors details',
    ];

    for (const actionName of expectedActions) {
      // Search for the specific action
      await expect(searchBox).toBeEnabled({ timeout: 10000 });
      await searchBox.clear();

      // Wait for previous search results to clear before typing new search
      await workflowsPage.page.getByText('Top results').waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});

      await searchBox.pressSequentially(actionName, { delay: 20 });

      // Wait for search results to filter (indicated by "Top results" appearing)
      await workflowsPage.page.getByText('Top results').waitFor({ state: 'visible', timeout: 30000 });

      // Expand "Other" section if it exists (label may vary across versions)
      const otherSection = workflowsPage.page.getByText(/^Other \(/);
      if (await otherSection.isVisible({ timeout: 2000 }).catch(() => false)) {
        await otherSection.click();

        // Wait for section's internal loading to complete
        await loadingMessages.first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
        await workflowsPage.page.waitForLoadState('domcontentloaded');
      }

      // Find all instances of this action (may include stale ones from previous installs)
      // Use radio role to match only action cards, not parent containers
      const actionElements = await workflowsPage.page.getByRole('radio', { name: new RegExp(actionName, 'i') }).all();

      if (actionElements.length === 0) {
        throw new Error(`Action '${actionName}' not found in search results`);
      }

      console.log(`Found ${actionElements.length} instance(s) of '${actionName}' - trying each until one works...`);

      let actionAdded = false;

      // Try each instance until we find one that's not stale
      for (let i = 0; i < actionElements.length; i++) {
        console.log(`  Trying instance ${i + 1}/${actionElements.length}...`);

        try {
          // Click on the action (force: true bypasses card overlay intercepting pointer events)
          await actionElements[i].click({ force: true });
          await workflowsPage.page.waitForLoadState('domcontentloaded');

          // Wait for the details panel to load and check if configuration is present
          // Stale actions only show "Execution settings" tab; valid actions have "Configure" tab
          try {
            const configureTab = workflowsPage.page.getByRole('tab', { name: 'Configure' });
            await configureTab.waitFor({ state: 'visible', timeout: 5000 });
            console.log(`✓ Action verified: ${actionName} - Configure tab is present`);
            actionAdded = true;

            // Close the dialog to prepare for next action
            const backButton = workflowsPage.page.getByRole('button', { name: 'Back' }).or(
              workflowsPage.page.getByLabel('Back')
            );
            if (await backButton.isVisible({ timeout: 1000 }).catch(() => false)) {
              await backButton.click();
              await workflowsPage.page.waitForLoadState('domcontentloaded');

              // Wait for action list to reload after going back
              await loadingMessages.first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
              await workflowsPage.page.waitForLoadState('domcontentloaded');
            }

            break;
          } catch (error) {
            const errorMsg = error.message || 'Unknown error';
            console.log(`  Instance ${i + 1} failed: ${errorMsg}`);

            // Go back to search results so next instance is clickable
            const backBtn = workflowsPage.page.getByRole('button', { name: 'Back' });
            if (await backBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
              await backBtn.click();
              await workflowsPage.page.waitForLoadState('domcontentloaded');
            }
          }
        } catch (error) {
          console.log(`  Instance ${i + 1} failed: ${error.message}, trying next...`);
        }
      }

      if (!actionAdded) {
        throw new Error(`Failed to add action '${actionName}' - all ${actionElements.length} instance(s) appear to be stale or invalid`);
      }
    }

    console.log('All exposed actions verified successfully');
  });

  test('should return identity system notifications when the action is tested', async ({ actionTestPage }) => {
    test.setTimeout(300000);
    await actionTestPage.openAction('Get latest identity system notifications');
    await actionTestPage.selectOption('Notification categories', 'Domain Controller coverage notifications');
    await actionTestPage.selectOption('duration', 'Last 7 days');
    await actionTestPage.testActionAndVerifyOutput('events');
  });

  test('should return domain controller sensor details when the action is tested', async ({ actionTestPage }) => {
    test.setTimeout(300000);
    await actionTestPage.openAction('Get domain controller sensors details');
    await actionTestPage.testActionAndVerifyOutput('domain_controllers');
  });
});
