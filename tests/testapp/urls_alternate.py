from __future__ import annotations

from django.urls import path

from tests.testapp import views


urlpatterns = (path('work/', views.spin_view, name='work'),)
