/*
 * Copyright 2020 znai maintainers
 * Copyright 2019 TWO SIGMA OPEN SOURCE, LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import * as Promise from "promise";
import { getDocId } from "./docMeta";
import { isTocItemIndex } from "./toc/TableOfContents";
import { mainPanelClassName } from "../layout/classNamesAndIds.js";

const index = { dirName: "", fileName: "index" };

class DocumentationNavigation {
  constructor() {
    this.listeners = [];

    window.addEventListener("popstate", (e) => {
      this.notifyNewUrl(currentDocumentUrl(), e.state);
    });
  }

  addUrlChangeListener(listener) {
    this.listeners.push(listener);
  }

  removeUrlChangeListener(listener) {
    const idx = this.listeners.indexOf(listener);
    if (idx === -1) {
      return;
    }

    this.listeners.splice(idx, 1);
  }

  fullPageUrl(relativePageUrl) {
    if (relativePageUrl.indexOf("#") === 0) {
      return relativePageUrl;
    }
    const relativePageUrlWithoutLeadingSlash =
      relativePageUrl.indexOf("/") === 0 ? relativePageUrl.substring(1) : relativePageUrl;

    return "/" + [getDocId(), relativePageUrlWithoutLeadingSlash].filter((part) => part.length > 0).join("/");
  }

  buildUrl(id) {
    if (isTocItemIndex(id)) {
      return this.fullPageUrl("");
    }

    return this.fullPageUrl(id.dirName + "/" + id.fileName + (id.pageSectionId ? "#" + id.pageSectionId : ""));
  }

  navigateToPage(id) {
    return this.navigateToUrl(this.buildUrl(id));
  }

  navigateToIndex() {
    return this.navigateToUrl(this.fullPageUrl(""));
  }

  navigateToUrl(url) {
    const mainPanel = window.document.querySelector("." + mainPanelClassName);
    const state = mainPanel ? { scrollTop: mainPanel.scrollTop } : {};

    // replace current state to save scroll position
    window.history.replaceState(state, null, window.location.href);

    window.history.pushState({ scrollTop: 0 }, null, url);
    return this.notifyNewUrl(currentDocumentUrl());
  }

  replaceUrl(url) {
    window.history.replaceState({}, null, url);
    return this.notifyNewUrl(currentDocumentUrl());
  }

  scrollToAnchor(anchorId) {
    const anchor = document.getElementById(anchorId);
    if (anchor) {
      anchor.scrollIntoView();
    }
  }

  notifyNewUrl(url, state) {
    const promises = this.listeners.map((l) => l(url, state));
    return Promise.all(promises);
  }

  currentPageLocation() {
    return {
      ...this.extractPageLocation(window.location.pathname),
      anchorId: window.location.hash.length ? window.location.hash.substring(1) : "",
    };
  }

  extractPageLocation(url) {
    url = url.endsWith("/") ? url.substring(0, url.length - 1) : url;
    const queryIdx = url.indexOf("?");
    url = queryIdx >= 0 ? url.substring(0, queryIdx) : url;
    const hashIdx = url.indexOf("#");
    const anchorId = hashIdx >= 0 ? url.substring(hashIdx + 1) : "";
    url = hashIdx >= 0 ? url.substring(0, hashIdx) : url;

    url = url.substring(1);
    if (url === getDocId() || !url.startsWith(getDocId())) {
      return index;
    }

    url = url.substring(getDocId().length);

    const parts = url.split("/").filter((p) => p !== ".." && p.length > 0);

    if (parts.length === 1) {
      return { dirName: "", fileName: parts[0], anchorId: anchorId };
    }

    return { dirName: parts[parts.length - 2], fileName: parts[parts.length - 1], anchorId: anchorId };
  }
}

function currentDocumentUrl() {
  return document.location.pathname + document.location.search + document.location.hash;
}

function joinPageIdParts(docId, dirName, fileName) {
  return [docId, dirName, fileName].filter((part) => !!part).join("/");
}

function currentPageIdWithDocId() {
  const pageLocation = documentationNavigation.currentPageLocation();
  return isTocItemIndex(pageLocation)
    ? getDocId()
    : joinPageIdParts(getDocId(), pageLocation.dirName, pageLocation.fileName);
}

function currentPageId() {
  const pageLocation = documentationNavigation.currentPageLocation();
  return joinPageIdParts(pageLocation.dirName, pageLocation.fileName);
}

function pageIdFromTocItem(tocItem) {
  return joinPageIdParts(getDocId(), tocItem.dirName, tocItem.fileName);
}

const documentationNavigation = new DocumentationNavigation();

export { documentationNavigation, currentPageIdWithDocId, currentPageId, pageIdFromTocItem };
