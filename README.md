# Happy Kids｜歡樂遊戲島

給 3-4 歲孩子點圖片探索的網頁遊戲，使用原生 HTML、CSS、JavaScript，不需要安裝套件或建置工具。
網站：https://maggie105.github.io/happy-kids/

## 目前包含
- 響應式首頁：支援桌面、平板與手機版面
- 五個遊戲世界入口：車車、動物、水果、益智、聲音（手繪水彩風卡片圖）
- 動物世界（可玩）：牛、羊、小雞、豬、鴨子、馬
  - 點一點：點動物會跳動，先播放該動物的真實叫聲錄音，再由語音唸出名字；六隻都認識得到一顆星星
  - 找一找：語音問「哪一個是小雞？」，三選一，答對有星星慶祝，答錯只有溫柔提示，沒有失敗
- 家長區入口
- 星星數量顯示與 LocalStorage 儲存機制
- 尚未開發的世界會顯示「準備中」提示

## 美術風格
手繪水彩／不透明水彩兒童繪本風：紙紋筆觸、鮮明但霧面的顏色、大形狀少細節、米白背景大量留白。
避免亮面塑膠玩具感、光滑 3D 渲染（AI 感）、高飽和螢光色與過多背景細節。
圖片與動物叫聲目前以 base64 data URI 放在 `js/assets.js`（GitHub 連接器推送只支援 UTF-8 文字檔）。

## 星星功能
遊戲模組可呼叫以下方法增加星星：

```js
window.HappyKids.addStars(1);
```

目前資料存在使用者自己的瀏覽器 LocalStorage；清除瀏覽器網站資料時，星星紀錄也會被清除。

## 動物叫聲來源（真實錄音，剪輯並做音量平衡）
- 牛牛：[Mudchute cow 1.ogg](https://commons.wikimedia.org/wiki/File:Mudchute_cow_1.ogg)，Secretlondon，CC BY-SA 3.0
- 綿羊：[Sheep bleating.ogg](https://commons.wikimedia.org/wiki/File:Sheep_bleating.ogg)，earthcalling，公有領域
- 小雞：[Baby Chick Hatching.webm](https://commons.wikimedia.org/wiki/File:Baby_Chick_Hatching.webm) 音訊片段，Two Drs Homestead，CC BY 3.0
- 小豬：[Mudchute pig 1/2/3.ogg](https://commons.wikimedia.org/wiki/File:Mudchute_pig_1.ogg)（三聲連接），Secretlondon，CC BY-SA 3.0
- 鴨子：[Mallard (Anas platyrhynchos) (W1CDR0001518 BD17).ogg](https://commons.wikimedia.org/wiki/File:Mallard_(Anas_platyrhynchos)_(W1CDR0001518_BD17).ogg)，British Library（錄音：Aubrey John Williams），CC BY-SA 4.0
- 馬兒：[Wiehern.ogg](https://commons.wikimedia.org/wiki/File:Wiehern.ogg)，Hü，公有領域

以上錄音經剪輯、音量平衡後以 MP3 形式使用；CC BY-SA 素材的改作版本依相同授權釋出。
