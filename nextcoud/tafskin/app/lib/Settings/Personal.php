<?php

declare(strict_types=1);

namespace OCA\TafSkin\Settings;

use OCA\TafSkin\AppInfo\Application;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\Settings\ISettings;

/** A mount point at the top of Personal settings → Appearance; main.js fills it. */
class Personal implements ISettings {
	public function getForm(): TemplateResponse {
		return new TemplateResponse(Application::APP_ID, 'personal', [], TemplateResponse::RENDER_AS_BLANK);
	}

	public function getSection(): string {
		return 'theming';
	}

	public function getPriority(): int {
		return 1;
	}
}
