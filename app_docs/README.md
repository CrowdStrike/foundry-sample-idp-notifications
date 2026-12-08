# Falcon IdP Domain and Connector Monitoring

Watches your identity infrastructure and tells you when something breaks. The app adds two Falcon Fusion workflow actions: one pulls the latest Falcon Identity Protection notifications about domain controller coverage and MFA or IDaaS connectors, and one returns the sensor details of your domain controllers, filtered by status (active, inactive, or limited functionality) and domain. Put them in a scheduled workflow and send yourself an email, webhook, or console notification whenever a connector or domain controller has a problem.

## Prerequisites

- **Falcon Foundry, Falcon Insight, Falcon Next-Gen SIEM, or Charlotte Agentic SOAR.** Any one of these [lets you install Falcon Foundry apps](https://docs.crowdstrike.com/access?ft:originId=y3b1305d). The base [execution entitlement tier](https://docs.crowdstrike.com/access?ft:originId=oe5fed33) includes 10,000 action executions a month.
- **Falcon Identity Protection.** Both actions read Falcon Identity Protection data: timeline notifications through its GraphQL API, and the sensors installed on your domain controllers.
- **Scopes.** The app asks for `identity-graphql:write` to run the Falcon Identity Protection GraphQL query that returns timeline notifications. It also requests `identity-assessment:read`, `identity-automation:read`, `identity-entities:read`, `identity-entities:write`, `identity-health:read`, and `identity-timeline:read` for the Falcon Identity Protection data behind the notifications and the domain controller sensor lookup.
- **Roles.** Installing needs App User, App Developer, or Falcon Administrator. The app defines no roles of its own, so anyone in the CID who can build Falcon Fusion workflows can use its actions once it's installed.

## Install and use

1. Open the app in **Falcon Foundry > App catalog** and click **Install now**.
2. Accept the permissions and click **Save and install**. The app has no pages; it adds two actions to Falcon Fusion.
3. Go to **Falcon Fusion** and create a workflow with a schedule trigger, for example every hour.
4. Add **Get latest identity system notifications** and pick the notification categories (domain controller coverage, connectors), the look-back window, and whether you want open or dismissed and resolved notifications. Add **Get domain controller sensors details** to check domain controller sensors by status and domain.
5. Add a condition on the results and a notification action, such as email, so you hear about inactive connectors or domain controllers with limited functionality before they become critical.

The source code for this app is on GitHub: <https://github.com/CrowdStrike/foundry-sample-idp-notifications>.
