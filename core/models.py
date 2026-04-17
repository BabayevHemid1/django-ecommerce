from django.db import models


class SiteSettings(models.Model):
    site_name = models.CharField(max_length=120, default='NovaShop')
    hero_title = models.CharField(max_length=200, default='Modern e-commerce for modern brands')
    hero_subtitle = models.TextField(default='Sell products, publish blogs, manage orders, and scale with API + Docker deployment.')
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.site_name
