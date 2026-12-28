import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { RigorProvider } from '@/context/RigorContext';
import { MasteryProvider } from '@/context/MasteryContext';
import { Home } from '@/pages/Home';
import { Reader } from '@/pages/Reader';
import { DocPage } from '@/pages/DocPage';
import { Downloads } from '@/pages/Downloads';
import { LiveDemo } from '@/pages/LiveDemo';
import { Simulator } from '@/pages/Simulator';
import { Assessments } from '@/pages/Assessments';
import { Library } from '@/pages/Library';
import { NotFound } from '@/pages/NotFound';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <RigorProvider>
        <MasteryProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="read" element={<Reader />} />
              <Route path="read/:docId" element={<DocPage />} />
              <Route path="downloads" element={<Downloads />} />
              <Route path="live-demo" element={<LiveDemo />} />
              <Route path="simulator" element={<Simulator />} />
              <Route path="assessments" element={<Assessments />} />
              <Route path="library" element={<Library />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </MasteryProvider>
      </RigorProvider>
    </BrowserRouter>
  );
}
