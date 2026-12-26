# 摸貓模擬器

![Project preview](docs/project-preview.webp)

[線上摸貓](https://christorng.idv.tw/pet-the-cat/)

俯視模式使用 Canvas 2D 繪製毛髮與布料。設定約 1.7 秒後收起，點「設定」可調整毛色、大小、胖瘦、呼嚕聲、夜間模式和全螢幕。偏好存在本機。

- 直接在身上撫摸，或沿直式左邊、橫式下方的虛線帶從頭滑到尾。空白鍵摸背，T 鍵摸尾巴。
- 滑鼠移過是輕撫，按住拖曳會加重。觸控按久會逐漸加重，也能切換「深揉」。逆毛的痕跡會留久一點。
- 拖住尾巴可往兩側擺、拉直或沿臀部收攏。放開會保留姿勢，尾端仍會輕擺。
- 點「3D」或拖曳空白處可旋轉，地墊與貓會一起轉動。點「俯視」回到原本畫面。實驗版以軟體繪製立體網格，手機效能和毛髮細節可能不及俯視模式。

本機用 `python -m http.server 8000` 啟動。以 Node.js 22+ 執行 `npm test`。GitHub Pages 靜態發布。

靈感來自 [zubu](https://pet-the-cat.pages.dev/) 及[開發日記](https://note.com/zubububu/n/n242b51de0e97)，為獨立實作，並未使用原站圖像、音訊或程式碼。[MIT License](LICENSE) 僅適用本專案原創程式與文件。
