document.addEventListener('DOMContentLoaded', () => {
    const jsonFileInput = document.getElementById('jsonFileInput');
    const fileNameDisplay = document.getElementById('fileNameDisplay');
    const downloadAllBtn = document.getElementById('downloadAllBtn');
    const downloadSelectedBtn = document.getElementById('downloadSelectedBtn');
    const assetTableBody = document.querySelector('#assetTable tbody');
    const selectAllCheckbox = document.getElementById('selectAllCheckbox');
    const jsonTextInput = document.getElementById('jsonTextInput');
    const parseJsonBtn = document.getElementById('parseJsonBtn');
    const shopifyPrefixInput = document.getElementById('shopifyPrefixInput');

    let assets = []; // To store parsed asset data

    // Function to process JSON data (from file or text area)
    function processJsonData(jsonData) {
        try {
            assets = extractAssetLinks(jsonData);
            renderAssetTable(assets);
            if (assets.length > 0) {
                downloadAllBtn.disabled = false;
                downloadSelectedBtn.disabled = false;
            } else {
                downloadAllBtn.disabled = true;
                downloadSelectedBtn.disabled = true;
            }
        } catch (error) {
            console.error('Error parsing JSON:', error);
            alert('无效的 JSON 数据。请确保格式正确。');
            assetTableBody.innerHTML = '';
            downloadAllBtn.disabled = true;
            downloadSelectedBtn.disabled = true;
        }
    }

    // Handle JSON file input change
    jsonFileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) {
            fileNameDisplay.textContent = '未选择文件';
            assetTableBody.innerHTML = '';
            downloadAllBtn.disabled = true;
            downloadSelectedBtn.disabled = true;
            return;
        }

        fileNameDisplay.textContent = file.name;
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const jsonData = JSON.parse(e.target.result);
                processJsonData(jsonData);
            } catch (error) {
                console.error('Error parsing JSON file:', error);
                alert('无效的 JSON 文件。请确保文件格式正确。');
                fileNameDisplay.textContent = '文件解析失败';
                assetTableBody.innerHTML = '';
                downloadAllBtn.disabled = true;
                downloadSelectedBtn.disabled = true;
            }
        };

        reader.readAsText(file);
    });

    // Handle JSON text input parsing
    parseJsonBtn.addEventListener('click', () => {
        const jsonText = jsonTextInput.value;
        if (!jsonText.trim()) {
            alert('请输入 JSON 内容。');
            return;
        }
        try {
            const jsonData = JSON.parse(jsonText);
            processJsonData(jsonData);
            fileNameDisplay.textContent = '从文本解析';
        } catch (error) {
            console.error('Error parsing JSON from text input:', error);
            alert('无效的 JSON 内容。请确保格式正确。');
            assetTableBody.innerHTML = '';
            downloadAllBtn.disabled = true;
            downloadSelectedBtn.disabled = true;
        }
    });

    // Helper function to extract asset links from JSON
    function extractAssetLinks(jsonData) {
        const links = [];

        // Recursive function to traverse JSON and find URLs
        function findUrls(obj) {
            for (const key in obj) {
                if (typeof obj[key] === 'string') {
                    let currentUrl = obj[key];
                    let isShopifyOriginal = false;

                    // Step 1: Check for shopify://shop_images/ prefix and replace if possible
                    if (currentUrl.startsWith('shopify://shop_images/')) {
                        isShopifyOriginal = true;
                        const shopifyPrefix = shopifyPrefixInput.value.trim();
                        if (shopifyPrefix) {
                            currentUrl = currentUrl.replace('shopify://shop_images/', shopifyPrefix);
                        } else {
                            // If no prefix, keep the shopify:// URL, but log a warning.
                            // We still want to display it if it's an asset.
                            console.warn(`Shopify URL found but no prefix provided for: ${currentUrl}. It might not be downloadable directly.`);
                        }
                    }

                    // Step 2: Normalize protocol-relative URLs (if not a shopify:// original and not already http/https)
                    if (currentUrl.startsWith('//') && !isShopifyOriginal) {
                        currentUrl = `https:${currentUrl}`;
                    }

                    // Step 3: Now check if the (potentially modified) URL is an asset URL
                    // And ensure it has a recognized protocol (http, https, or original shopify)
                    if ((currentUrl.startsWith('http://') || currentUrl.startsWith('https://') || (isShopifyOriginal && currentUrl.startsWith('shopify://'))) && isAssetUrl(currentUrl)) {
                        const fileName = currentUrl.substring(currentUrl.lastIndexOf('/') + 1).split('?')[0];
                        links.push({ url: currentUrl, fileName, type: getAssetType(currentUrl) });
                    }
                } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                    findUrls(obj[key]);
                }
            }
        }

        findUrls(jsonData);
        return links;
    }

    function isAssetUrl(url) {
        const assetExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.mp4', '.mov', '.webm', '.ogg', '.mp3', '.wav', '.pdf', '.zip', '.rar', '.7z', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'];
        return assetExtensions.some(ext => url.toLowerCase().includes(ext));
    }

    function getAssetType(url) {
        if (url.match(/\.(jpeg|jpg|png|gif|webp|svg)$/i)) return 'image';
        if (url.match(/\.(mp4|mov|webm|ogg)$/i)) return 'video';
        if (url.match(/\.(mp3|wav)$/i)) return 'audio';
        if (url.match(/\.(pdf)$/i)) return 'pdf';
        return 'other';
    }

    // Render asset table
    function renderAssetTable(assetList) {
        assetTableBody.innerHTML = '';
        if (assetList.length === 0) {
            assetTableBody.innerHTML = '<tr><td colspan="4" style="text-align: center;">未找到素材链接。</td></tr>';
            return;
        }

        assetList.forEach((asset, index) => {
            const row = assetTableBody.insertRow();
            row.dataset.index = index;
            row.classList.add('asset-row'); // Add a class for styling and event delegation
            row.innerHTML = `
                <td><input type="checkbox" class="asset-checkbox"></td>
                <td>${getPreviewHtml(asset)}</td>
                <td>${asset.fileName}</td>
                <td><button class="button primary download-single-btn" data-url="${asset.url}" data-filename="${asset.fileName}">下载</button></td>
            `;

            const checkbox = row.querySelector('.asset-checkbox');

            // Toggle checkbox when the row is clicked, but not on button or checkbox itself
            row.addEventListener('click', (event) => {
                // Prevent toggling if the click originated from the button or checkbox
                if (event.target.classList.contains('download-single-btn') || event.target === checkbox) {
                    return;
                }
                checkbox.checked = !checkbox.checked;
                row.classList.toggle('selected', checkbox.checked);
            });

            // Update row styling when checkbox is directly clicked
            checkbox.addEventListener('change', () => {
                row.classList.toggle('selected', checkbox.checked);
            });
        });
    }

    function getPreviewHtml(asset) {
        switch (asset.type) {
            case 'image':
                return `<img src="${asset.url}" alt="${asset.fileName}" style="max-width: 80px; max-height: 80px;">`;
            case 'video':
                return `<video src="${asset.url}" controls style="max-width: 80px; max-height: 80px;"></video>`;
            case 'audio':
                return `<audio src="${asset.url}" controls style="width: 80px;"></audio>`;
            case 'pdf':
                return `<span>PDF 文件</span>`; // Or an icon
            default:
                return `<span>文件</span>`; // Or a generic icon
        }
    }

    // Handle select all/deselect all
    selectAllCheckbox.addEventListener('change', (event) => {
        document.querySelectorAll('.asset-checkbox').forEach(checkbox => {
            checkbox.checked = event.target.checked;
        });
    });

    // Handle individual download button click
    assetTableBody.addEventListener('click', (event) => {
        if (event.target.classList.contains('download-single-btn')) {
            const url = event.target.dataset.url;
            const filename = event.target.dataset.filename;
            downloadFile(url, filename);
        }
    });

    // Handle download all button click
    downloadAllBtn.addEventListener('click', () => {
        if (assets.length > 0) {
            batchDownload(assets);
        }
    });

    // Handle download selected button click
    downloadSelectedBtn.addEventListener('click', () => {
        const selectedAssets = Array.from(document.querySelectorAll('.asset-checkbox:checked'))
            .map(checkbox => assets[checkbox.closest('tr').dataset.index]);
        if (selectedAssets.length > 0) {
            batchDownload(selectedAssets);
        } else {
            alert('请选择要下载的素材。');
        }
    });

    // Function to initiate a single file download
    async function downloadFile(url, filename) {
        if (url.startsWith('http://') || url.startsWith('https://')) {
            try {
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`无法下载文件: ${response.status} ${response.statusText}`);
                }
                const blob = await response.blob();
                saveAs(blob, filename);
            } catch (error) {
                console.error(`下载 ${url} 失败:`, error);
                alert(`下载 ${filename} 失败。请检查控制台或稍后重试。`);
            }
        } else if (url.startsWith('shopify://')) {
            alert(`此链接是 Shopify 内部链接 (${url})，无法直接下载。请确保在 “Shopify 图片前缀” 字段中提供有效的 CDN 前缀，以便将其转换为可下载的 HTTP/HTTPS 链接。`);
        } else {
            alert(`无法下载此文件: ${url}。不支持的协议或链接格式。`);
        }
    }

    // Function to handle batch download (as zip)
    async function batchDownload(filesToDownload) {
        if (filesToDownload.length === 0) return;

        alert('开始批量下载，请稍候...这可能需要一些时间，具体取决于文件大小和数量。');
        const zip = new JSZip();
        let skippedFiles = [];

        const fetchPromises = filesToDownload.map(async (file) => {
            if (file.url.startsWith('shopify://')) {
                console.warn(`Skipping direct download for Shopify internal link in batch: ${file.url}. Please provide a valid CDN prefix.`);
                skippedFiles.push(file.fileName);
                return null; // Skip this file for zipping
            }
            try {
                const response = await fetch(file.url);
                if (!response.ok) {
                    console.warn(`Failed to fetch ${file.url}: ${response.statusText}`);
                    return null; // Return null for failed fetches
                }
                const blob = await response.blob();
                zip.file(file.fileName, blob);
            } catch (error) {
                console.error(`Error downloading ${file.url}:`, error);
                return null; // Return null for errors
            }
        });

        await Promise.all(fetchPromises);

        if (skippedFiles.length > 0) {
            alert(`以下文件因是 Shopify 内部链接且未提供 CDN 前缀而被跳过下载: \n${skippedFiles.join('\n')}`);
        }

        // Generate the zip file
        zip.generateAsync({ type: 'blob' })
            .then(function (content) {
                saveAs(content, 'shopify_assets.zip');
                alert('批量下载完成！');
            })
            .catch(error => {
                console.error('Error generating zip file:', error);
                alert('生成压缩包失败。请查看控制台了解详情。');
            });
    }

    // Initial state setup
    downloadAllBtn.disabled = true;
    downloadSelectedBtn.disabled = true;
});
