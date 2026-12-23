# Pet the Cat · 摸貓模擬器

獨立實作的瀏覽器互動小品，靈感來自 [zubu 的摸貓模擬器](https://pet-the-cat.pages.dev/) 與[開發日記](https://note.com/zubububu/n/n242b51de0e97)。未使用原站的程式碼、圖像或音訊，也不是原作者的官方版本。

- Canvas 2D 程序生成貓咪、毛髮與布料，不依賴外部素材或第三方函式庫。
- 滑鼠移動、觸控撫摸；空白鍵摸背，T 鍵摸尾巴。
- 彈簧阻尼模擬背部下陷、頭部與尾巴回彈；撫摸時改變毛髮方向、表情與呼嚕聲。
- 13 種毛色、大小與胖瘦、夜間模式、全螢幕、瀏覽器本機設定儲存。
- Web Audio 合成呼嚕聲（需使用者先啟用聲音）。
- 不需要伺服器、帳號或 API；沒有追蹤與外部資料傳輸（作者連結除外）。

## 本機執行
使用任意靜態 HTTP 伺服器，例如 `python -m http.server 8000`，再開啟 http://localhost:8000/ 。也可以使用 VS Code Live Server。因採用 ES modules，不建議直接以 file:// 開啟。

## 測試
Node.js 22+：`npm test`。

## 部署
GitHub Pages 使用 GitHub Actions；若尚未啟用，請在 Settings → Pages → Source 選 GitHub Actions。網站無建置與付費服務需求。

## 目前限制
此版本為獨立的 2D 程序繪圖版本，而非原站的畫面或物理效果逐像素複製；尚不包含馬匹模式。裝置與瀏覽器的全螢幕及音訊支援依平台而異。

## License

The original software and documentation authored for this repository are licensed under the [MIT License](LICENSE). Third-party code, dependencies, models, datasets, taxonomic data, images, media, tutorial materials, and other content retain their own licenses and are not relicensed by this notice. User content, private records, credentials and personal data are not included in this license grant.
