// Последний рубеж для ошибок отрисовки: всё, что не поймал errorElement маршрутов
// (сам роутер, AuthProvider, корневой макет), попадает сюда - вместо белого экрана
// пользователь видит сообщение и кнопку «Обновить».
//
// Ошибки отрисовки в React ловит только классовый компонент (getDerivedStateFromError) -
// функционального аналога нет, поэтому здесь, в виде исключения, класс.
// Ошибки запросов сюда не попадают: их показывают showApiError / ApiErrorView.
import { UI_TEXTS } from '@app/shared';
import { Button, Container } from '@mantine/core';
import { Component } from 'react';
import { MessagePage } from './MessagePage';

export class AppErrorBoundary extends Component {
  state = { hasError: false };

  // React вызывает при ошибке в любом дочернем компоненте; возвращённый объект - новое состояние.
  // Текст ошибки и стек React сам выводит в консоль браузера в режиме разработки.
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Container size="lg" px="md">
        <MessagePage
          title={UI_TEXTS.crashTitle}
          text={UI_TEXTS.crashText}
          action={<Button onClick={() => window.location.reload()}>{UI_TEXTS.reload}</Button>}
        />
      </Container>
    );
  }
}
