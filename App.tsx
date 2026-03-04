import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { GlobalContextProviders } from "./components/_globalContextProviders";
import Page_0 from "./pages/admin.tsx";
import PageLayout_0 from "./pages/admin.pageLayout.tsx";
import Page_1 from "./pages/login.tsx";
import PageLayout_1 from "./pages/login.pageLayout.tsx";
import Page_2 from "./pages/_index.tsx";
import PageLayout_2 from "./pages/_index.pageLayout.tsx";
import Page_3 from "./pages/profile.tsx";
import PageLayout_3 from "./pages/profile.pageLayout.tsx";
import Page_4 from "./pages/duties.new.tsx";
import PageLayout_4 from "./pages/duties.new.pageLayout.tsx";
import Page_5 from "./pages/admin.users.tsx";
import PageLayout_5 from "./pages/admin.users.pageLayout.tsx";
import Page_6 from "./pages/duties.$dutyId.tsx";
import PageLayout_6 from "./pages/duties.$dutyId.pageLayout.tsx";
import Page_7 from "./pages/admin.car-types.tsx";
import PageLayout_7 from "./pages/admin.car-types.pageLayout.tsx";
import Page_8 from "./pages/admin.users.$userId.tsx";
import PageLayout_8 from "./pages/admin.users.$userId.pageLayout.tsx";
import Page_9 from "./pages/duties.$dutyId.edit.tsx";
import PageLayout_9 from "./pages/duties.$dutyId.edit.pageLayout.tsx";
import Page_10 from "./pages/admin.document-types.tsx";
import PageLayout_10 from "./pages/admin.document-types.pageLayout.tsx";
import Page_11 from "./pages/admin.service-categories.tsx";
import PageLayout_11 from "./pages/admin.service-categories.pageLayout.tsx";
import Page_12 from "./pages/admin.subscription-plans.tsx";
import PageLayout_12 from "./pages/admin.subscription-plans.pageLayout.tsx";

if (!window.requestIdleCallback) {
  window.requestIdleCallback = (cb) => {
    setTimeout(cb, 1);
  };
}

import "./base.css";

const fileNameToRoute = new Map([["./pages/admin.tsx","/admin"],["./pages/login.tsx","/login"],["./pages/_index.tsx","/"],["./pages/profile.tsx","/profile"],["./pages/duties.new.tsx","/duties/new"],["./pages/admin.users.tsx","/admin/users"],["./pages/duties.$dutyId.tsx","/duties/:dutyId"],["./pages/admin.car-types.tsx","/admin/car-types"],["./pages/admin.users.$userId.tsx","/admin/users/:userId"],["./pages/duties.$dutyId.edit.tsx","/duties/:dutyId/edit"],["./pages/admin.document-types.tsx","/admin/document-types"],["./pages/admin.service-categories.tsx","/admin/service-categories"],["./pages/admin.subscription-plans.tsx","/admin/subscription-plans"]]);
const fileNameToComponent = new Map([
    ["./pages/admin.tsx", Page_0],
["./pages/login.tsx", Page_1],
["./pages/_index.tsx", Page_2],
["./pages/profile.tsx", Page_3],
["./pages/duties.new.tsx", Page_4],
["./pages/admin.users.tsx", Page_5],
["./pages/duties.$dutyId.tsx", Page_6],
["./pages/admin.car-types.tsx", Page_7],
["./pages/admin.users.$userId.tsx", Page_8],
["./pages/duties.$dutyId.edit.tsx", Page_9],
["./pages/admin.document-types.tsx", Page_10],
["./pages/admin.service-categories.tsx", Page_11],
["./pages/admin.subscription-plans.tsx", Page_12],
  ]);

function makePageRoute(filename: string) {
  const Component = fileNameToComponent.get(filename);
  return <Component />;
}

function toElement({
  trie,
  fileNameToRoute,
  makePageRoute,
}: {
  trie: LayoutTrie;
  fileNameToRoute: Map<string, string>;
  makePageRoute: (filename: string) => React.ReactNode;
}) {
  return [
    ...trie.topLevel.map((filename) => (
      <Route
        key={fileNameToRoute.get(filename)}
        path={fileNameToRoute.get(filename)}
        element={makePageRoute(filename)}
      />
    )),
    ...Array.from(trie.trie.entries()).map(([Component, child], index) => (
      <Route
        key={index}
        element={
          <Component>
            <Outlet />
          </Component>
        }
      >
        {toElement({ trie: child, fileNameToRoute, makePageRoute })}
      </Route>
    )),
  ];
}

type LayoutTrieNode = Map<
  React.ComponentType<{ children: React.ReactNode }>,
  LayoutTrie
>;
type LayoutTrie = { topLevel: string[]; trie: LayoutTrieNode };
function buildLayoutTrie(layouts: {
  [fileName: string]: React.ComponentType<{ children: React.ReactNode }>[];
}): LayoutTrie {
  const result: LayoutTrie = { topLevel: [], trie: new Map() };
  Object.entries(layouts).forEach(([fileName, components]) => {
    let cur: LayoutTrie = result;
    for (const component of components) {
      if (!cur.trie.has(component)) {
        cur.trie.set(component, {
          topLevel: [],
          trie: new Map(),
        });
      }
      cur = cur.trie.get(component)!;
    }
    cur.topLevel.push(fileName);
  });
  return result;
}

function NotFound() {
  return (
    <div>
      <h1>Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <p>Go back to the <a href="/" style={{ color: 'blue' }}>home page</a>.</p>
    </div>
  );
}

import { useLocation, useNavigationType } from "react-router-dom";

export default function ScrollManager() {
  const { pathname, search, hash } = useLocation();
  const navType = useNavigationType(); // "PUSH" | "REPLACE" | "POP"

  useEffect(() => {
    // Back/forward: keep browser-like behavior
    if (navType === "POP") return;

    // Hash links: let the browser scroll to the anchor
    if (hash) return;

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search, hash, navType]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <GlobalContextProviders>
        <Routes>
          {toElement({ trie: buildLayoutTrie({
"./pages/admin.tsx": PageLayout_0,
"./pages/login.tsx": PageLayout_1,
"./pages/_index.tsx": PageLayout_2,
"./pages/profile.tsx": PageLayout_3,
"./pages/duties.new.tsx": PageLayout_4,
"./pages/admin.users.tsx": PageLayout_5,
"./pages/duties.$dutyId.tsx": PageLayout_6,
"./pages/admin.car-types.tsx": PageLayout_7,
"./pages/admin.users.$userId.tsx": PageLayout_8,
"./pages/duties.$dutyId.edit.tsx": PageLayout_9,
"./pages/admin.document-types.tsx": PageLayout_10,
"./pages/admin.service-categories.tsx": PageLayout_11,
"./pages/admin.subscription-plans.tsx": PageLayout_12,
}), fileNameToRoute, makePageRoute })} 
          <Route path="*" element={<NotFound />} />
        </Routes>
      </GlobalContextProviders>
    </BrowserRouter>
  );
}
