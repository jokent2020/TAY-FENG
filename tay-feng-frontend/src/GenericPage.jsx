import React from 'react';
import { marked } from 'marked';

const GenericPage = ({ page }) => {
  const { title, content } = page;
  const html = marked(content || '');
  return (
    <div className="max-w-5xl mx-auto p-6 min-h-screen glass">
      <h1 className="text-3xl font-serif text-stone-900 mb-4">{title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
};

export default GenericPage;
