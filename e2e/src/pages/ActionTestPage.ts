import { Page, expect } from '@playwright/test';
import { WorkflowsPage } from '@crowdstrike/foundry-playwright';

/**
 * Runs one of the app's workflow actions with the Fusion workflow builder's "Test action" button.
 * The test runs the function handler live, so it fails if the Falcon Identity Protection call is denied.
 */
export class ActionTestPage extends WorkflowsPage {
  private draftName: string | null = null;

  constructor(page: Page) {
    super(page);
  }

  async openAction(actionName: string): Promise<void> {
    return this.withTiming(async () => {
      await this.navigateToWorkflows();
      await this.createNewWorkflow();
      await this.page.getByText('On demand').first().click();
      await this.page.getByRole('button', { name: 'Next' }).click();
      await this.page.getByText('Add next').waitFor({ state: 'visible', timeout: 10000 });

      await this.page.getByTestId('add-next-menu-container').getByTestId('context-menu-seq-action-button').click();
      const searchBox = this.page.getByRole('searchbox').or(this.page.getByPlaceholder(/search/i));
      await searchBox.waitFor({ state: 'visible', timeout: 10000 });
      await this.page.getByText('This may take a few moments').first().waitFor({ state: 'hidden', timeout: 60000 });
      await searchBox.pressSequentially(actionName, { delay: 20 });
      await this.page.getByText('Top results').waitFor({ state: 'visible', timeout: 30000 });

      const actionTile = this.page.getByTestId('content-item')
        .filter({ has: this.page.getByRole('radio', { name: new RegExp(actionName, 'i') }) })
        .first();
      await actionTile.click();
      await this.page.getByRole('tab', { name: 'Configure' }).waitFor({ state: 'visible', timeout: 15000 });
    }, `Open action: ${actionName}`);
  }

  async selectOption(field: string, option: string): Promise<void> {
    await this.page.getByRole('dialog').getByRole('combobox', { name: field }).click();
    await this.page.getByRole('option', { name: option }).click();
    await this.page.keyboard.press('Escape');
  }

  // Runs the action and checks that it completed and returned the expected output field.
  // Testing an action saves the workflow as a draft, which deleteDraft() removes.
  async testActionAndVerifyOutput(outputField: string): Promise<void> {
    return this.withTiming(async () => {
      const panel = this.page.getByRole('dialog');
      await panel.getByRole('button', { name: 'Test action' }).click();
      await expect(panel.getByText(/^(Completed|Failed)$/)).toBeVisible({ timeout: 180000 });

      // The draft gets its final name when it's saved, so read it after the test runs
      const draftHeading = this.page.getByRole('heading', { level: 2, name: /^New workflow for/ });
      this.draftName = (await draftHeading.textContent())?.trim() || null;

      await expect(panel.getByText('Completed', { exact: true })).toBeVisible();
      await expect(panel.getByText(outputField, { exact: true })).toBeVisible();
      this.logger.success(`Action test completed and returned ${outputField}`);
    }, 'Test action');
  }

  async deleteDraft(): Promise<void> {
    if (!this.draftName) return;
    const name = this.draftName;
    this.draftName = null;
    await this.navigateToWorkflows();
    const row = this.page.getByRole('row').filter({ has: this.page.getByRole('link', { name, exact: true }) });
    await row.getByRole('button', { name: 'Open menu' }).click();
    await this.page.getByRole('menuitem', { name: 'Delete workflow' }).click();
    const dialog = this.page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Delete workflow' }).click();
    await expect(dialog).toBeHidden();
    this.logger.success(`Deleted draft workflow: ${name}`);
  }
}
