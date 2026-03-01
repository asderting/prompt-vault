const BASE = '/api';

async function request(path: string, options?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res;
}

async function json(path: string, options?: RequestInit) {
  const res = await request(path, options);
  return res.json();
}

// Categories
export const getCategories = () => json('/categories');
export const createCategory = (name: string) =>
  json('/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
export const updateCategory = (id: string, data: { name?: string; cover_image_id?: string | null }) =>
  json(`/categories/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
export const deleteCategory = (id: string) =>
  json(`/categories/${id}`, { method: 'DELETE' });
export const reorderCategories = (order: { id: string; sort_order: number }[]) =>
  json('/categories/reorder', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order }) });
export const getCategoryPrompts = (categoryId: string) =>
  json(`/categories/${categoryId}/prompts`);

// Prompts
export const createPrompt = (data: { category_id: string; title?: string; prompt_text?: string; notes?: string }) =>
  json('/prompts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
export const getPrompt = (id: string) => json(`/prompts/${id}`);
export const updatePrompt = (id: string, data: { title?: string; prompt_text?: string; notes?: string; cover_image_id?: string | null }) =>
  json(`/prompts/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
export const deletePrompt = (id: string) =>
  json(`/prompts/${id}`, { method: 'DELETE' });
export const reorderPrompts = (order: { id: string; sort_order: number }[]) =>
  json('/prompts/reorder', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order }) });
export const copyPrompt = (id: string, targetCategoryId: string) =>
  json(`/prompts/${id}/copy`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target_category_id: targetCategoryId }) });
export const movePrompt = (id: string, targetCategoryId: string) =>
  json(`/prompts/${id}/move`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ target_category_id: targetCategoryId }) });
export const duplicatePrompt = (id: string, includeImages: boolean) =>
  json(`/prompts/${id}/duplicate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ include_images: includeImages }) });
export const bulkAction = (action: string, promptIds: string[], targetCategoryId?: string) =>
  json('/prompts/bulk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, prompt_ids: promptIds, target_category_id: targetCategoryId }) });

// Images
export const uploadImages = (promptId: string, files: File[]) => {
  const formData = new FormData();
  files.forEach(f => formData.append('images', f));
  return json(`/images/upload/${promptId}`, { method: 'POST', body: formData });
};
export const deleteImage = (id: string) =>
  json(`/images/${id}`, { method: 'DELETE' });
export const reorderImages = (order: { id: string; sort_order: number }[]) =>
  json('/images/reorder', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order }) });
export const setImageAsCover = (imageId: string) =>
  json(`/images/${imageId}/set-cover`, { method: 'PUT' });
export const restoreImage = (image: any) =>
  json('/images/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) });

export const imageThumbUrl = (id: string) => `${BASE}/images/${id}/thumb`;
export const imageFullUrl = (id: string) => `${BASE}/images/${id}/full`;

// PNG Info
export const extractPngInfo = (file: File) => {
  const formData = new FormData();
  formData.append('image', file);
  return json('/png-info/extract', { method: 'POST', body: formData });
};
export const createPromptFromPng = (file: File, categoryId: string) => {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('category_id', categoryId);
  return json('/png-info/create-prompt', { method: 'POST', body: formData });
};

// Backup
export const exportBackup = () => request('/backup/export');
export const importBackup = (file: File) => {
  return file.arrayBuffer().then(buffer =>
    json('/backup/import', { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: buffer })
  );
};
