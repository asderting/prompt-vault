import { Routes, Route } from 'react-router-dom';
import TopBar from './components/TopBar';
import CategoriesPage from './pages/CategoriesPage';
import CategoryPage from './pages/CategoryPage';
import PromptPage from './pages/PromptPage';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<CategoriesPage />} />
          <Route path="/category/:categoryId" element={<CategoryPage />} />
          <Route path="/prompt/:promptId" element={<PromptPage />} />
        </Routes>
      </main>
    </div>
  );
}
