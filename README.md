# Happy Kids｜歡樂遊戲島

給 3-4 歲孩子點圖片探索的網頁遊戲，使用原生 HTML、CSS、JavaScript，不需要安裝套件或建置工具。
網站：https://maggie105.github.io/happy-kids/

## 目前包含
- 響應式首頁：支援桌面、平板與手機版面
- 五個遊戲世界入口：車車、動物、水果、益智、聲音（手繪水彩風卡片圖）
- 動物世界（可玩）：大象、貓咪、小狗、羊咩咩、猴子、獅子
  - 點一點：點動物會跳動，先播放該動物的真實叫聲錄音，再由語音唸出名字；六隻都認識得到一顆星星
  - 找一找：語音問「哪一個是貓咪？」，三選一，答對有星星慶祝，答錯只有溫柔提示，沒有失敗
- 益智世界（可玩）：拼圖、記憶翻牌、著色、樂器
  - 拼圖：六隻原創救援小狗 4 塊（可切換 6 塊），點選或拖放碎片，拼好得星星
  - 記憶翻牌：3 對救援小狗找一樣的，配對成功唸名字，全部找到得星星
  - 著色：消防小狗／醫護小狗／小魚線條圖，選顏色點部位填色
  - 樂器：木琴、鼓、鈴鐺、鋼琴，點一點發出好聽的聲音
- 水果世界（可玩）：蘋果、香蕉、橘子、葡萄、草莓、西瓜
  - 點一點：點水果會跳動，語音唸「紅色的蘋果」等顏色＋名字；六種都點過得星星
  - 水果攤找一找：在小狗水果攤場景裡點出語音問的水果（香蕉兩串都算），找到有亮圈慶祝，每找到 3 個得星星
- 車車世界、聲音世界：準備中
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
- 大象：[elephant_trumpeting](https://freesound.org/people/okaywhatever444/sounds/885934/)（單聲明亮號角），okaywhatever444，CC0
- 貓咪：[Meow.ogg](https://commons.wikimedia.org/wiki/File:Meow.ogg)，Dan Crosby，CC BY-SA 3.0
- 小狗：[Barking of a dog.ogg](https://commons.wikimedia.org/wiki/File:Barking_of_a_dog.ogg)，Amada44，CC BY-SA 3.0
- 羊咩咩：[Sheep bleating.ogg](https://commons.wikimedia.org/wiki/File:Sheep_bleating.ogg)，earthcalling，公有領域
- 猴子：[happy.monkey.01](https://freesound.org/people/samuelburt/sounds/133127/)（短促開心叫聲），samuelburt，CC0
- 獅子：[Lion roaring](https://freesound.org/people/Bidone/sounds/69572/)（兩聲低吼），Bidone，CC0

以上錄音經剪輯、音量平衡後以 MP3 形式使用；CC BY-SA 素材的改作版本依相同授權釋出。

