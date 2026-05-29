/**
 * AURA Store — Интерактивный интернет-магазин
 * Управление состоянием конфигуратора, добавление в корзину и анимация Drawer
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- Данные о товарах ---
  const productsDatabase = {
    'aura-chrono': {
      emoji: '⌚',
      category: 'Умные часы',
      basePrice: 28900
    },
    'aura-buds': {
      emoji: '🎧',
      category: 'Аудио',
      price: 12900
    },
    'aura-ring': {
      emoji: '💍',
      category: 'Здоровье',
      price: 19900
    },
    'aura-band': {
      emoji: '⚡',
      category: 'Фитнес',
      price: 6900
    }
  };

  // --- Состояние корзины ---
  let cart = [];

  // --- Состояние конфигуратора главного товара ---
  let currentConfig = {
    color: 'titanium',
    colorName: 'Титановый Серый',
    size: '44',
    price: 28900
  };

  // --- DOM элементы ---
  const body = document.body;
  const mainImage = document.getElementById('main-product-image');
  const colorButtons = document.querySelectorAll('.color-btn');
  const colorNameText = document.getElementById('color-name');
  const sizeButtons = document.querySelectorAll('.size-btn');
  const showcasePriceText = document.getElementById('showcase-price');
  
  // Добавление в корзину
  const addToCartBtn = document.getElementById('add-to-cart-btn');
  const cartTrigger = document.getElementById('cart-trigger');
  const cartCounter = document.getElementById('cart-counter');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartClose = document.getElementById('cart-close');
  const cartItemsContainer = document.getElementById('cart-items-container');
  const cartTotalPriceText = document.getElementById('cart-total-price');
  const checkoutBtn = document.getElementById('checkout-btn');

  // Быстрые карточки товаров в гриде
  const quickAddButtons = document.querySelectorAll('.card-add-btn');

  // ==========================================
  // 1. КОНФИГУРАТОР ГЛАВНОГО ТОВАРА
  // ==========================================

  // Выбор цвета
  colorButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const color = btn.getAttribute('data-color');
      const name = btn.getAttribute('data-name');
      const basePrice = parseInt(btn.getAttribute('data-price'));

      // 1. Смена активного класса кнопок
      colorButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // 2. Смена темы оформления всей страницы
      body.className = `color-theme-${color}`;

      // 3. Обновление объекта конфигурации
      currentConfig.color = color;
      currentConfig.colorName = name;
      currentConfig.price = basePrice;
      colorNameText.innerText = name;

      // 4. Обновление цены с учетом размера
      recalculateShowcasePrice();
      
      // Элемент легкого «дыхания» картинки при переключении
      mainImage.style.transform = 'scale(0.9) rotate(-3deg)';
      setTimeout(() => {
        mainImage.style.transform = '';
      }, 300);
    });
  });

  // Выбор размера
  sizeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      sizeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      currentConfig.size = btn.getAttribute('data-size');
      recalculateShowcasePrice();
    });
  });

  // Перерасчет цены для витрины
  function recalculateShowcasePrice() {
    let finalPrice = currentConfig.price;
    
    // Если выбран корпус 46мм, добавляем 1500 рублей
    if (currentConfig.size === '46') {
      finalPrice += 1500;
    }

    showcasePriceText.innerText = formatPrice(finalPrice);
  }

  // ==========================================
  // 2. УПРАВЛЕНИЕ КОРЗИНОЙ
  // ==========================================

  // Слушатель добавления главного товара
  addToCartBtn.addEventListener('click', () => {
    let finalPrice = currentConfig.price;
    if (currentConfig.size === '46') finalPrice += 1500;

    const item = {
      id: `aura-chrono-${currentConfig.color}-${currentConfig.size}`,
      name: `AURA Chrono (${currentConfig.colorName}, ${currentConfig.size} мм)`,
      emoji: '⌚',
      price: finalPrice,
      quantity: 1
    };

    addToCart(item);
    
    // Анимация кнопки
    const oldText = addToCartBtn.querySelector('.btn-text').innerText;
    addToCartBtn.querySelector('.btn-text').innerText = 'Добавлено! ✓';
    addToCartBtn.style.background = '#10b981';
    
    setTimeout(() => {
      addToCartBtn.querySelector('.btn-text').innerText = oldText;
      addToCartBtn.style.background = '';
    }, 1200);
  });

  // Слушатель быстрого добавления из грида товаров
  quickAddButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation(); // Исключаем переход
      const card = btn.closest('.product-card');
      const id = card.getAttribute('data-id');
      const price = parseInt(card.getAttribute('data-price'));
      const name = card.getAttribute('data-name');
      const dbItem = productsDatabase[id];

      const item = {
        id: id,
        name: name,
        emoji: dbItem.emoji,
        price: price,
        quantity: 1
      };

      addToCart(item);

      // Микро-анимация кнопки ➕ -> ✓
      btn.innerText = '✓';
      btn.style.background = 'var(--success-color)';
      btn.style.borderColor = 'transparent';
      setTimeout(() => {
        btn.innerText = '➕';
        btn.style.background = '';
        btn.style.borderColor = '';
      }, 1000);
    });
  });

  // Добавить в корзину в стейт
  function addToCart(newItem) {
    const existingIndex = cart.findIndex(item => item.id === newItem.id);

    if (existingIndex > -1) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push(newItem);
    }

    updateCartUI();
    animateCartCounter();
  }

  // Обновление UI корзины
  function updateCartUI() {
    // 1. Обновляем счетчик на иконке
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCounter.innerText = totalCount;
    
    if (totalCount === 0) {
      cartCounter.style.transform = 'scale(0)';
      cartItemsContainer.innerHTML = `
        <div class="cart-empty-message">
          <p>В корзине пока пусто 🛒</p>
        </div>
      `;
      checkoutBtn.disabled = true;
    } else {
      cartCounter.style.transform = 'scale(1)';
      checkoutBtn.disabled = false;

      // Отрисовка товаров
      cartItemsContainer.innerHTML = '';
      cart.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'cart-item';
        itemEl.innerHTML = `
          <div class="cart-item-emoji">${item.emoji}</div>
          <div class="cart-item-details">
            <h4 class="cart-item-title">${item.name}</h4>
            <span class="cart-item-price">${formatPrice(item.price)}</span>
          </div>
          <div class="cart-item-controls">
            <button class="cart-item-delete" data-id="${item.id}">Удалить</button>
            <div class="qty-counter">
              <button class="qty-btn dec-qty" data-id="${item.id}">-</button>
              <span class="qty-val">${item.quantity}</span>
              <button class="qty-btn inc-qty" data-id="${item.id}">+</button>
            </div>
          </div>
        `;
        cartItemsContainer.appendChild(itemEl);
      });

      // Привязка кнопок управления внутри корзины
      attachCartEvents();
    }

    // Общая стоимость
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotalPriceText.innerText = formatPrice(totalPrice);
  }

  // Привязка событий внутри Drawer'а
  function attachCartEvents() {
    // Удаление
    document.querySelectorAll('.cart-item-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        cart = cart.filter(item => item.id !== id);
        updateCartUI();
      });
    });

    // Увеличение количества
    document.querySelectorAll('.inc-qty').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = cart.find(item => item.id === id);
        if (item) {
          item.quantity += 1;
          updateCartUI();
        }
      });
    });

    // Уменьшение количества
    document.querySelectorAll('.dec-qty').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const item = cart.find(item => item.id === id);
        if (item) {
          item.quantity -= 1;
          if (item.quantity <= 0) {
            cart = cart.filter(c => c.id !== id);
          }
          updateCartUI();
        }
      });
    });
  }

  // Анимация подпрыгивания счетчика корзины
  function animateCartCounter() {
    cartCounter.style.transform = 'scale(1.4)';
    setTimeout(() => {
      cartCounter.style.transform = 'scale(1)';
    }, 300);
  }

  // ==========================================
  // 3. ОТКРЫТИЕ / ЗАКРЫТИЕ КОРЗИНЫ DRAWER
  // ==========================================
  
  cartTrigger.addEventListener('click', () => {
    cartDrawer.classList.add('active');
  });

  cartClose.addEventListener('click', () => {
    cartDrawer.classList.remove('active');
  });

  // Закрытие при клике по размытому фону вне корзины
  cartDrawer.addEventListener('click', (e) => {
    if (e.target === cartDrawer) {
      cartDrawer.classList.remove('active');
    }
  });

  // Оформление заказа
  checkoutBtn.addEventListener('click', () => {
    // Имитация успешной оплаты
    alert('🎉 Заказ успешно оформлен!\n\nСпасибо за покупку в магазине AURA. В ближайшее время наш робот-курьер свяжется с вами для доставки.');
    cart = [];
    updateCartUI();
    cartDrawer.classList.remove('active');
  });

  // Вспомогательные утилиты форматирования
  function formatPrice(number) {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(number);
  }
});
