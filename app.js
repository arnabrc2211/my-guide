// 1. DOM ELEMENT SELECTION REFERENCE
const btnToggleMenu = document.getElementById('btn-toggle-menu');
const sidebarPanel = document.getElementById('sidebar-panel');

const btnNew = document.getElementById('btn-new');
const btnOpen = document.getElementById('btn-open');
const btnSave = document.getElementById('btn-save');
const fallbackFilePicker = document.getElementById('fallback-file-picker');
const btnAddSibling = document.getElementById('btn-add-sibling');
const btnAddChild = document.getElementById('btn-add-child');
const btnRename = document.getElementById('btn-rename');
const btnDelete = document.getElementById('btn-delete');
const fileNameSpan = document.getElementById('file-name');
const treeContainer = document.getElementById('tree-container');
const textEditor = document.getElementById('text-editor');
const statusText = document.getElementById('status-text');

// Text Format Control Node Links
const btnBold = document.getElementById('btn-bold');
const btnItalic = document.getElementById('btn-italic');
const btnUnderline = document.getElementById('btn-underline');
const btnListUl = document.getElementById('btn-list-ul');
const btnListOl = document.getElementById('btn-list-ol');

// 2. RUNTIME INTERNAL MEMORY STATE VARIABLES
let fileHandle = null;
let notebookData = null;
let selectedNodeId = null;
let fallbackFileName = "notebook.json";

// Set tracking dictionary mapping to preserve collapsed/expanded UI states across redraws
let collapsedNodesState = {};

// Unique ID utility generator
function generateUniqueId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Mobile Responsive Flyout Interception Panel Controls
btnToggleMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebarPanel.classList.toggle('active');
});

// Auto collapse slide panel layout if interaction occurs outside tree bounds on mobile views
document.addEventListener('click', (e) => {
    if (window.innerWidth < 768 && sidebarPanel.classList.contains('active')) {
        if (!sidebarPanel.contains(e.target) && e.target !== btnToggleMenu) {
            sidebarPanel.classList.remove('active');
        }
    }
});

// Helper to unlock UI buttons once data is loaded or created blank
function unlockInterface() {
    btnSave.disabled = false;
    btnAddSibling.disabled = false;
    btnAddChild.disabled = false;
    btnRename.disabled = false;
    btnDelete.disabled = false;
    
    selectedNodeId = null;
    textEditor.innerHTML = '';
    textEditor.setAttribute('contenteditable', 'false');
    
    renderTree();
    
    if (window.innerWidth < 768) {
        sidebarPanel.classList.add('active');
    }
}

// 3. FILE SYSTEM STORAGE ENGINE UTILITIES

// Create Blank New Notebook Tree Structure
btnNew.addEventListener('click', () => {
    if (notebookData && !confirm("Create a new blank notebook? Unsaved changes in your current workspace will be discarded.")) {
        return;
    }
    
    fileHandle = null;
    collapsedNodesState = {}; // Clear toggle states
    fallbackFileName = "untitled-notebook.json";
    fileNameSpan.textContent = fallbackFileName;
    
    // Seed with a default structural root element
    notebookData = [{
        id: generateUniqueId(),
        title: "Root Chapter",
        content: "Welcome to your new notebook. Click 'Add Child' or 'Add Sibling' to build out your tree nodes.",
        children: []
    }];
    
    unlockInterface();
    selectNode(notebookData[0].id);
    updateStatus("Initialized a blank tree-structure workspace in volatile memory.");
});

// Open click handler with built-in HTTP mobile context fallback routing
btnOpen.addEventListener('click', async () => {
    if ('showOpenFilePicker' in window && window.isSecureContext) {
        try {
            const [handle] = await window.showOpenFilePicker({
                types: [{
                    description: 'JSON Guide Data Files',
                    accept: { 'application/json': ['.json'] }
                }],
                multiple: false
            });
            
            fileHandle = handle;
            const file = await fileHandle.getFile();
            const content = await file.text();
            
            notebookData = JSON.parse(content);
            fileNameSpan.textContent = file.name;
            collapsedNodesState = {}; // Reset toggle tracking index
            
            unlockInterface();
            updateStatus("File loaded directly via File System API.");
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error(err);
                alert("Failed to process the chosen file map layout array structures.");
            }
        }
    } else {
        updateStatus("Unsecure HTTP connection detected. Using input stream fallback...");
        fallbackFilePicker.click();
    }
});

// Catch file assignment events when utilizing fallback file inputs
fallbackFilePicker.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    fallbackFileName = file.name;
    fileNameSpan.textContent = file.name;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            notebookData = JSON.parse(event.target.result);
            fileHandle = null;
            collapsedNodesState = {};
            unlockInterface();
            updateStatus("File loaded successfully using browser local stream.");
        } catch (err) {
            console.error(err);
            alert("Error parsing raw JSON structural arrays. Check data formatting.");
        }
    };
    reader.readAsText(file);
});

// Save Function with native push updates & mobile client file generation streams
async function saveFile() {
    if (!notebookData) return;
    
    if (selectedNodeId) {
        const activeNode = findNodeById(notebookData, selectedNodeId);
        if (activeNode) activeNode.content = textEditor.innerHTML;
    }
    
    if (fileHandle) {
        try {
            const writable = await fileHandle.createWritable();
            await writable.write(JSON.stringify(notebookData, null, 4));
            await writable.close();
            updateStatus("Saved directly back to the original source file storage path.");
            return;
        } catch (err) {
            console.error(err);
            updateStatus("Direct save error, trying file export download route instead...");
        }
    }

    try {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(notebookData, null, 4));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", fileHandle ? "notebook_updated.json" : fallbackFileName);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        updateStatus("Data file package packaged and pushed via browser download stream.");
    } catch (err) {
        console.error(err);
        alert("Could not process and save updated tree hierarchy data objects out to storage targets.");
    }
}

btnSave.addEventListener('click', saveFile);

// App Window Keyboard Intercept Listener
window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (!btnSave.disabled) saveFile();
    }
});

// 4. TREE COMPONENT VIEW GENERATION RENDERING
function renderTree() {
    treeContainer.innerHTML = '';
    if (!notebookData) return;
    
    const rootUl = document.createElement('ul');
    notebookData.forEach(node => {
        rootUl.appendChild(createNodeDomElement(node));
    });
    treeContainer.appendChild(rootUl);
}

function createNodeDomElement(node) {
    const li = document.createElement('li');
    
    const nodeDiv = document.createElement('div');
    nodeDiv.className = 'tree-node';
    nodeDiv.dataset.id = node.id;
    
    if (node.id === selectedNodeId) {
        nodeDiv.classList.add('selected');
    }
    
    // Add custom branch interactive chevron switch button elements if child links exist
    const hasChildren = node.children && node.children.length > 0;
    
    if (hasChildren) {
        const chevron = document.createElement('span');
        chevron.className = 'tree-toggle-chevron';
        
        // Read persistence map values to align state configuration rules
        const isCollapsed = collapsedNodesState[node.id] === true;
        if (!isCollapsed) {
            chevron.classList.add('expanded');
        }
        chevron.textContent = '▶';
        
        // Capture chevron click interrupts exclusively to switch layout view toggle tags
        chevron.addEventListener('click', (e) => {
            e.stopPropagation(); // Avoid triggering parent node content selection
            
            const currentlyCollapsed = collapsedNodesState[node.id] === true;
            if (currentlyCollapsed) {
                delete collapsedNodesState[node.id];
            } else {
                collapsedNodesState[node.id] = true;
            }
            renderTree(); // Fast structural UI tree recalculation redraw
        });
        
        nodeDiv.appendChild(chevron);
    } else {
        // Childless node placeholder alignment spacing blocks
        const spacer = document.createElement('span');
        spacer.className = 'tree-toggle-spacer';
        nodeDiv.appendChild(spacer);
    }
    
    // Append the primary title string element text
    const titleText = document.createElement('span');
    titleText.textContent = node.title || 'Untitled Node';
    nodeDiv.appendChild(titleText);
    
    nodeDiv.addEventListener('click', (e) => {
        e.stopPropagation();
        selectNode(node.id);
        
        if (window.innerWidth < 768) {
            sidebarPanel.classList.remove('active');
        }
    });
    
    li.appendChild(nodeDiv);
    
    // Process child listings elements inside deep recursive layouts
    if (hasChildren) {
        const childUl = document.createElement('ul');
        childUl.className = 'tree-branch-children';
        
        if (collapsedNodesState[node.id] === true) {
            childUl.classList.add('collapsed');
        }
        
        node.children.forEach(child => {
            childUl.appendChild(createNodeDomElement(child));
        });
        li.appendChild(childUl);
    }
    
    return li;
}

// 5. EDITOR ACTIVE NODE STATE SYNCHRONISATION CONTROLLERS
function selectNode(id) {
    if (selectedNodeId) {
        const currentActive = findNodeById(notebookData, selectedNodeId);
        if (currentActive) currentActive.content = textEditor.innerHTML;
    }
    
    selectedNodeId = id;
    
    document.querySelectorAll('.tree-node').forEach(el => {
        el.classList.toggle('selected', el.dataset.id === id);
    });
    
    const node = findNodeById(notebookData, id);
    if (node) {
        textEditor.innerHTML = node.content || '';
        textEditor.setAttribute('contenteditable', 'true');
        updateStatus(`Editing Node Asset Context: "${node.title}"`);
    }
}

function findNodeById(nodes, id) {
    for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children && node.children.length > 0) {
            const found = findNodeById(node.children, id);
            if (found) return found;
        }
    }
    return null;
}

function findParentAndIndex(nodes, id) {
    for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].children && nodes[i].children.length > 0) {
            const index = nodes[i].children.findIndex(c => c.id === id);
            if (index !== -1) {
                return { parentArray: nodes[i].children, index: index };
            }
            const deepResult = findParentAndIndex(nodes[i].children, id);
            if (deepResult) return deepResult;
        }
    }
    return null;
}

function updateStatus(msg) {
    statusText.textContent = msg;
}

// 6. TREE STRUCTURAL MANIPULATION ATOMIC COMMITS

// ADD SIBLING
btnAddSibling.addEventListener('click', () => {
    if (!notebookData) return;
    
    const newTitle = prompt("Enter sibling node title:", "New Node");
    if (!newTitle) return;

    const newNode = {
        id: generateUniqueId(),
        title: newTitle,
        content: "",
        children: []
    };

    if (!selectedNodeId) {
        notebookData.push(newNode);
    } else {
        const parentInfo = findParentAndIndex(notebookData, selectedNodeId);
        if (parentInfo) {
            parentInfo.parentArray.splice(parentInfo.index + 1, 0, newNode);
            
            // Auto expand parent node container so the sibling is visible
            const parentNode = findParentByChildId(notebookData, selectedNodeId);
            if (parentNode && collapsedNodesState[parentNode.id]) {
                delete collapsedNodesState[parentNode.id];
            }
        } else {
            const index = notebookData.findIndex(n => n.id === selectedNodeId);
            if (index !== -1) notebookData.splice(index + 1, 0, newNode);
        }
    }
    
    renderTree();
    selectNode(newNode.id);
});

// ADD CHILD
btnAddChild.addEventListener('click', () => {
    if (!selectedNodeId || !notebookData) {
        alert("Please select a target tree element first to assign sub-nodes.");
        return;
    }

    const newTitle = prompt("Enter child node title:", "Sub Node");
    if (!newTitle) return;

    const targetNode = findNodeById(notebookData, selectedNodeId);
    if (targetNode) {
        if (!targetNode.children) targetNode.children = [];
        
        const newNode = {
            id: generateUniqueId(),
            title: newTitle,
            content: "",
            children: []
        };
        
        targetNode.children.push(newNode);
        
        // Auto unlock tree expansion visibility flag tracking mapping for modified parent node
        if (collapsedNodesState[selectedNodeId]) {
            delete collapsedNodesState[selectedNodeId];
        }
        
        renderTree();
        selectNode(newNode.id);
    }
});

// Secondary helper lookup utility finding structural parent objects rather than index values exclusively
function findParentByChildId(nodes, childId) {
    for (const node of nodes) {
        if (node.children && node.children.some(c => c.id === childId)) return node;
        if (node.children && node.children.length > 0) {
            const found = findParentByChildId(node.children, childId);
            if (found) return found;
        }
    }
    return null;
}

// RENAME NODE
btnRename.addEventListener('click', () => {
    if (!selectedNodeId || !notebookData) return;

    const targetNode = findNodeById(notebookData, selectedNodeId);
    if (targetNode) {
        const updatedTitle = prompt("Rename element title:", targetNode.title);
        if (updatedTitle && updatedTitle.trim() !== "") {
            targetNode.title = updatedTitle.trim();
            renderTree();
        }
    }
});

// DELETE NODE
btnDelete.addEventListener('click', () => {
    if (!selectedNodeId || !notebookData) return;

    if (!confirm("Are you sure you want to permanently delete this node and all of its nested children?")) return;

    const parentInfo = findParentAndIndex(notebookData, selectedNodeId);
    if (parentInfo) {
        parentInfo.parentArray.splice(parentInfo.index, 1);
    } else {
        const index = notebookData.findIndex(n => n.id === selectedNodeId);
        if (index !== -1) notebookData.splice(index, 1);
    }
    
    // Clean up local layout dictionary tracking tags memory leaks
    delete collapsedNodesState[selectedNodeId];

    selectedNodeId = null;
    textEditor.innerHTML = '';
    textEditor.setAttribute('contenteditable', 'false');
    renderTree();
    updateStatus("Node deleted from memory workspace.");
});

// 7. RICH TEXT WYSIWYG EXECUTIVE RUNTIME
function format(command, value = null) {
    if (textEditor.getAttribute('contenteditable') !== 'true') return;
    document.execCommand(command, false, value);
    textEditor.focus();
}

btnBold.addEventListener('click', () => format('bold'));
btnItalic.addEventListener('click', () => format('italic'));
btnUnderline.addEventListener('click', () => format('underline'));
btnListUl.addEventListener('click', () => format('insertUnorderedList'));
btnListOl.addEventListener('click', () => format('insertOrderedList'));
