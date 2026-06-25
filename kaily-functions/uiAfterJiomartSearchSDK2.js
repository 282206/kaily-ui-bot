import { executeForSdkNode } from './jiomartCategoryHorizontalPlp.js';

export async function execute(result = {}) {
  try {
    const response = await executeForSdkNode(result, 'jiomartSearchSDK2');
    const _agent_custom_components = response._agent_custom_components;
    const finalResponse = {
      _agent_custom_components,
    };

    return finalResponse;
  } catch (err) {
    const safeMessage = String(err?.message || err || 'Unknown error').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character]);
    const _agent_custom_components = `<div style="background:#fff;border:1px solid #A8DDF5;border-radius:8px;color:#D00000;font-family:Inter,ui-sans-serif,system-ui;padding:14px;">Unable to load JioMart products: ${safeMessage}</div>`;
    const finalResponse = {
      _agent_custom_components,
    };

    return finalResponse;
  }
}

export default execute;
