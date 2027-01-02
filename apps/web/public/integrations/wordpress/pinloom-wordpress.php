<?php
/**
 * Plugin Name: Pinloom Website Feedback
 * Description: Adds the Pinloom feedback widget to your WordPress site so clients can pin notes directly on the page.
 * Version: 1.0.0
 * Author: Morrowood Studio
 * Author URI: https://morrowoodstudio.dev
 * License: MIT
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('admin_menu', function () {
    add_options_page(
        'Pinloom Website Feedback',
        'Pinloom',
        'manage_options',
        'pinloom',
        'pinloom_render_settings_page'
    );
});

add_action('admin_init', function () {
    register_setting('pinloom_settings', 'pinloom_project_key', [
        'type' => 'string',
        'sanitize_callback' => 'sanitize_text_field',
        'default' => '',
    ]);
    register_setting('pinloom_settings', 'pinloom_widget_url', [
        'type' => 'string',
        'sanitize_callback' => 'esc_url_raw',
        'default' => 'https://pinloom.morrowoodstudio.dev/widget.js',
    ]);
});

function pinloom_render_settings_page()
{
    if (!current_user_can('manage_options')) {
        return;
    }
    ?>
    <div class="wrap">
        <h1>Pinloom Website Feedback</h1>
        <p>Paste the project key from your Pinloom project setup screen. The widget script is added to every public page footer.</p>
        <form method="post" action="options.php">
            <?php settings_fields('pinloom_settings'); ?>
            <table class="form-table">
                <tr>
                    <th scope="row"><label for="pinloom_project_key">Project key</label></th>
                    <td>
                        <input type="text" id="pinloom_project_key" name="pinloom_project_key"
                               value="<?php echo esc_attr(get_option('pinloom_project_key', '')); ?>"
                               class="regular-text" placeholder="pk_live_..." />
                    </td>
                </tr>
                <tr>
                    <th scope="row"><label for="pinloom_widget_url">Widget script URL</label></th>
                    <td>
                        <input type="url" id="pinloom_widget_url" name="pinloom_widget_url"
                               value="<?php echo esc_attr(get_option('pinloom_widget_url', 'https://pinloom.morrowoodstudio.dev/widget.js')); ?>"
                               class="regular-text" />
                        <p class="description">Change this only if you self-host Pinloom or use a custom domain.</p>
                    </td>
                </tr>
            </table>
            <?php submit_button(); ?>
        </form>
    </div>
    <?php
}

add_action('wp_footer', function () {
    $key = trim((string) get_option('pinloom_project_key', ''));
    if ($key === '') {
        return;
    }
    $url = trim((string) get_option('pinloom_widget_url', 'https://pinloom.morrowoodstudio.dev/widget.js'));
    if ($url === '') {
        $url = 'https://pinloom.morrowoodstudio.dev/widget.js';
    }
    printf(
        '<script src="%s" data-pinloom-key="%s" defer></script>',
        esc_url($url),
        esc_attr($key)
    );
});
